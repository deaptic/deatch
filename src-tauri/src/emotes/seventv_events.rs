use std::fmt;

use serde::Deserialize;
use serde_json::{json, Value};

use super::dto::{EmoteEntry, StvEmote};
use super::events::{EmoteSetSwitched, EmoteSetUpdated, Rename, SevenTvReconnected};
use super::seventv_cosmetics;
use crate::platform::emit::emit;
use crate::platform::subscriptions::Feed;
use crate::twitch::client::ids::{SevenTvEmoteSetId, SevenTvUserId, UserId};

const EMOTE_SET_UPDATE: &str = "emote_set.update";
const USER_UPDATE: &str = "user.update";
const OP_DISPATCH: u8 = 0;
const OP_SUBSCRIBE: u8 = 35;
const OP_UNSUBSCRIBE: u8 = 36;

#[derive(Clone, Debug, PartialEq, Eq, Hash, Deserialize, specta::Type)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum SevenTvTopic {
    EmoteSet { id: SevenTvEmoteSetId },
    User { id: SevenTvUserId },
    Channel { id: UserId },
}

impl fmt::Display for SevenTvTopic {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::EmoteSet { id } => write!(f, "emote_set={id}"),
            Self::User { id } => write!(f, "user={id}"),
            Self::Channel { id } => write!(f, "channel={id}"),
        }
    }
}

impl SevenTvTopic {
    fn requests(&self, op: u8) -> Vec<String> {
        let subscribe = |kind: &str, condition: Value| {
            json!({ "op": op, "d": { "type": kind, "condition": condition } }).to_string()
        };
        match self {
            Self::EmoteSet { id } => vec![subscribe(EMOTE_SET_UPDATE, json!({ "object_id": id }))],
            Self::User { id } => vec![subscribe("user.*", json!({ "object_id": id }))],
            Self::Channel { id } => {
                let channel = json!({ "ctx": "channel", "platform": "TWITCH", "id": id });
                ["entitlement.*", "cosmetic.*", "emote_set.*"]
                    .into_iter()
                    .map(|kind| subscribe(kind, channel.clone()))
                    .collect()
            }
        }
    }
}

pub struct SevenTv;

impl Feed for SevenTv {
    type Topic = SevenTvTopic;
    const NAME: &'static str = "7tv";
    const URL: &'static str = "wss://events.7tv.io/v3";

    fn join(topic: &SevenTvTopic) -> Vec<String> {
        topic.requests(OP_SUBSCRIBE)
    }

    fn leave(topic: &SevenTvTopic) -> Vec<String> {
        topic.requests(OP_UNSUBSCRIBE)
    }

    fn receive(app: &tauri::AppHandle, text: &str) {
        let Some((kind, body)) = dispatch(text) else {
            return;
        };
        match kind.as_str() {
            EMOTE_SET_UPDATE => {
                if let Some(update) = emote_set_update(body) {
                    emit(app, update);
                }
            }
            USER_UPDATE => {
                if let Some(switched) = emote_set_switch(body) {
                    emit(app, switched);
                }
            }
            "cosmetic.create" => {
                if let Some(created) = seventv_cosmetics::cosmetic(body) {
                    emit(app, created);
                }
            }
            "entitlement.create" | "entitlement.delete" => {
                let granted = kind == "entitlement.create";
                if let Some(entitled) = seventv_cosmetics::entitlement(body, granted) {
                    emit(app, entitled);
                }
            }
            _ => {}
        }
    }

    fn reconnected(app: &tauri::AppHandle) {
        emit(app, SevenTvReconnected);
    }
}

#[derive(Deserialize)]
struct Frame {
    op: u8,
    #[serde(default)]
    d: Value,
}

#[derive(Deserialize)]
struct Dispatch {
    #[serde(rename = "type")]
    kind: String,
    #[serde(default)]
    body: Value,
}

#[derive(Deserialize)]
struct Body {
    id: SevenTvEmoteSetId,
    #[serde(default)]
    actor: Option<Actor>,
    #[serde(default)]
    pushed: Vec<Change>,
    #[serde(default)]
    pulled: Vec<Change>,
    #[serde(default)]
    updated: Vec<Change>,
}

#[derive(Deserialize)]
struct Actor {
    #[serde(default)]
    username: Option<String>,
    #[serde(default)]
    display_name: Option<String>,
}

#[derive(Deserialize)]
struct Change {
    key: String,
    #[serde(default)]
    value: Value,
    #[serde(default)]
    old_value: Value,
}

fn emote(value: Value) -> Option<StvEmote> {
    logged(serde_json::from_value(value))
}

fn logged<T>(parsed: serde_json::Result<T>) -> Option<T> {
    parsed
        .inspect_err(|e| log::warn!("7tv frame unreadable: {e}"))
        .ok()
}

fn emote_changes(changes: Vec<Change>) -> impl Iterator<Item = Change> {
    changes.into_iter().filter(|c| c.key == "emotes")
}

fn dispatch(text: &str) -> Option<(String, Value)> {
    let frame: Frame = logged(serde_json::from_str(text))?;
    if frame.op != OP_DISPATCH {
        return None;
    }
    let Dispatch { kind, body } = logged(serde_json::from_value(frame.d))?;
    Some((kind, body))
}

#[derive(Deserialize)]
struct Switch {
    id: SevenTvUserId,
    #[serde(default)]
    actor: Option<Actor>,
    #[serde(default)]
    updated: Vec<Change>,
}

#[derive(Deserialize)]
struct NamedSet {
    #[serde(default)]
    name: Option<String>,
}

fn emote_set_switch(body: Value) -> Option<EmoteSetSwitched> {
    let switch: Switch = logged(serde_json::from_value(body))?;
    let connections = switch
        .updated
        .into_iter()
        .find(|c| c.key == "connections")?;
    let fields: Vec<Change> = logged(serde_json::from_value(connections.value))?;
    let set = fields.into_iter().find(|f| f.key == "emote_set")?;
    let name = serde_json::from_value::<NamedSet>(set.value)
        .ok()
        .and_then(|s| s.name);
    Some(EmoteSetSwitched {
        user_id: switch.id,
        name,
        actor: switch.actor.and_then(Actor::name),
    })
}

impl Actor {
    fn name(self) -> Option<String> {
        self.display_name.or(self.username)
    }
}

fn emote_set_update(body: Value) -> Option<EmoteSetUpdated> {
    let body: Body = logged(serde_json::from_value(body))?;

    let added: Vec<_> = emote_changes(body.pushed)
        .filter_map(|c| emote(c.value))
        .map(EmoteEntry::from)
        .collect();
    let removed: Vec<_> = emote_changes(body.pulled)
        .filter_map(|c| emote(c.old_value))
        .map(|e| e.name)
        .collect();
    let renamed: Vec<_> = emote_changes(body.updated)
        .filter_map(|c| match (emote(c.old_value), emote(c.value)) {
            (Some(old), Some(new)) if old.name != new.name => Some(Rename {
                from: old.name,
                to: new.name,
            }),
            _ => None,
        })
        .collect();

    if added.is_empty() && removed.is_empty() && renamed.is_empty() {
        return None;
    }
    let actor = body.actor.and_then(Actor::name);
    Some(EmoteSetUpdated {
        id: body.id,
        actor,
        added,
        removed,
        renamed,
    })
}

#[cfg(test)]
mod tests {
    use super::{dispatch, emote_set_switch, emote_set_update, EmoteSetUpdated, EMOTE_SET_UPDATE};
    use serde_json::{json, Value};

    fn parse_update(text: &str) -> Option<EmoteSetUpdated> {
        let (kind, body) = dispatch(text)?;
        if kind != EMOTE_SET_UPDATE {
            return None;
        }
        emote_set_update(body)
    }

    fn frame(body: Value) -> String {
        json!({ "op": 0, "d": { "type": "emote_set.update", "body": body } }).to_string()
    }

    fn update_json(text: &str) -> Option<Value> {
        parse_update(text).map(|u| serde_json::to_value(u).unwrap())
    }

    #[test]
    fn collects_added_removed_and_renamed_emotes() {
        let text = frame(json!({
            "id": "set1",
            "actor": { "username": "viewer1", "display_name": "Viewer1" },
            "pushed": [{ "key": "emotes", "value": { "id": "e1", "name": "Pog" } }],
            "pulled": [{ "key": "emotes", "old_value": { "id": "e2", "name": "Kek" } }],
            "updated": [{
                "key": "emotes",
                "old_value": { "id": "e3", "name": "Old" },
                "value": { "id": "e3", "name": "New" },
            }],
        }));
        assert_eq!(
            update_json(&text),
            Some(json!({
                "id": "set1",
                "actor": "Viewer1",
                "added": [{ "name": "Pog", "url": "https://cdn.7tv.app/emote/e1/1x.webp", "overlay": false }],
                "removed": ["Kek"],
                "renamed": [{ "from": "Old", "to": "New" }],
            }))
        );
    }

    #[test]
    fn falls_back_to_username_for_actor() {
        let text = frame(json!({
            "id": "set1",
            "actor": { "username": "viewer1" },
            "pushed": [{ "key": "emotes", "value": { "id": "e1", "name": "Pog" } }],
        }));
        assert_eq!(update_json(&text).unwrap()["actor"], json!("viewer1"));
    }

    #[test]
    fn keeps_emote_changes_next_to_other_shaped_values() {
        let text = frame(json!({
            "id": "set1",
            "updated": [{ "key": "name", "old_value": "Old set", "value": "New set" }],
            "pushed": [{ "key": "emotes", "value": { "id": "e1", "name": "Pog" } }],
        }));
        assert_eq!(
            update_json(&text).unwrap()["added"][0]["name"],
            json!("Pog")
        );
    }

    #[test]
    fn ignores_non_emote_changes_and_unchanged_names() {
        let text = frame(json!({
            "id": "set1",
            "pushed": [{ "key": "name", "value": { "id": "x", "name": "x" } }],
            "updated": [{
                "key": "emotes",
                "old_value": { "id": "e3", "name": "Same" },
                "value": { "id": "e3", "name": "Same" },
            }],
        }));
        assert_eq!(update_json(&text), None);
    }

    #[test]
    fn ignores_other_ops_and_event_types() {
        let hello = json!({ "op": 1, "d": {} }).to_string();
        let other =
            json!({ "op": 0, "d": { "type": "user.update", "body": { "id": "u1" } } }).to_string();
        assert_eq!(update_json(&hello), None);
        assert_eq!(update_json(&other), None);
        assert_eq!(update_json("not json"), None);
    }

    #[test]
    fn reads_an_emote_set_switch_from_a_user_update() {
        let body = json!({
            "id": "u1",
            "actor": { "username": "viewer1", "display_name": "Viewer1" },
            "updated": [{
                "key": "connections",
                "index": 0,
                "value": [{
                    "key": "emote_set",
                    "old_value": { "id": "s1", "name": "Old" },
                    "value": { "id": "s2", "name": "Winter" },
                }],
            }],
        });
        assert_eq!(
            serde_json::to_value(emote_set_switch(body).unwrap()).unwrap(),
            json!({ "userId": "u1", "name": "Winter", "actor": "Viewer1" })
        );
        let renamed = json!({ "id": "u1", "updated": [{ "key": "username", "value": "x" }] });
        assert!(emote_set_switch(renamed).is_none());
    }
}
