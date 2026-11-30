use serde::Deserialize;
use serde_json::{json, Value};

use super::dto::{EmoteEntry, StvEmote};
use super::events::{EmoteSetUpdated, Rename, SevenTvReconnected};
use crate::platform::emit::emit;
use crate::platform::subscriptions::Feed;
use crate::twitch::client::ids::SevenTvEmoteSetId;

const EMOTE_SET_UPDATE: &str = "emote_set.update";
const OP_DISPATCH: u8 = 0;
const OP_SUBSCRIBE: u8 = 35;
const OP_UNSUBSCRIBE: u8 = 36;

pub struct SevenTv;

impl Feed for SevenTv {
    type Topic = SevenTvEmoteSetId;
    const NAME: &'static str = "7tv";
    const URL: &'static str = "wss://events.7tv.io/v3";

    fn join(topic: &SevenTvEmoteSetId) -> String {
        request(OP_SUBSCRIBE, topic)
    }

    fn leave(topic: &SevenTvEmoteSetId) -> String {
        request(OP_UNSUBSCRIBE, topic)
    }

    fn receive(app: &tauri::AppHandle, text: &str) {
        if let Some(update) = parse_update(text) {
            emit(app, update);
        }
    }

    fn reconnected(app: &tauri::AppHandle) {
        emit(app, SevenTvReconnected);
    }
}

fn request(op: u8, set_id: &SevenTvEmoteSetId) -> String {
    json!({
        "op": op,
        "d": { "type": EMOTE_SET_UPDATE, "condition": { "object_id": set_id } },
    })
    .to_string()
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
    body: Body,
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

fn parse_update(text: &str) -> Option<EmoteSetUpdated> {
    let frame: Frame = logged(serde_json::from_str(text))?;
    if frame.op != OP_DISPATCH {
        return None;
    }
    let Dispatch { kind, body } = logged(serde_json::from_value(frame.d))?;
    if kind != EMOTE_SET_UPDATE {
        return None;
    }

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
    let actor = body.actor.and_then(|a| a.display_name.or(a.username));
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
    use super::parse_update;
    use serde_json::{json, Value};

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
}
