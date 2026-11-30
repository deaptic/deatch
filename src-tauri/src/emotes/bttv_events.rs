use serde::Deserialize;
use serde_json::{json, Value};

use super::dto::{bttv_url, BttvEmote, EmoteEntry};
use super::events::{BttvChange, BttvEmotesChanged, BttvReconnected, BttvUserUpdated};
use crate::platform::emit::emit;
use crate::platform::subscriptions::Feed;
use crate::twitch::client::ids::UserId;

pub struct Bttv;

impl Feed for Bttv {
    type Topic = UserId;
    const NAME: &'static str = "bttv";
    const URL: &'static str = "wss://sockets.betterttv.net/ws";

    fn join(topic: &UserId) -> Vec<String> {
        vec![request("join_channel", topic)]
    }

    fn leave(topic: &UserId) -> Vec<String> {
        vec![request("part_channel", topic)]
    }

    fn receive(app: &tauri::AppHandle, text: &str) {
        let Some(Frame { name, data }) = logged(serde_json::from_str(text)) else {
            return;
        };
        if name == "lookup_user" {
            if let Some(user) = user(data) {
                emit(app, user);
            }
        } else if let Some(changed) = change(&name, data) {
            emit(app, changed);
        }
    }

    fn reconnected(app: &tauri::AppHandle) {
        emit(app, BttvReconnected);
    }
}

pub fn broadcast_me(broadcaster_id: &UserId, user_id: &UserId) -> String {
    json!({
        "name": "broadcast_me",
        "data": {
            "provider": "twitch",
            "providerId": user_id,
            "channel": format!("twitch:{broadcaster_id}"),
        },
    })
    .to_string()
}

fn request(name: &str, broadcaster_id: &UserId) -> String {
    json!({ "name": name, "data": { "name": format!("twitch:{broadcaster_id}") } }).to_string()
}

#[derive(Deserialize)]
struct Frame {
    name: String,
    #[serde(default)]
    data: Value,
}

#[derive(Deserialize)]
struct Created {
    channel: String,
    emote: BttvEmote,
}

#[derive(Deserialize)]
struct Updated {
    channel: String,
    emote: Partial,
}

#[derive(Deserialize)]
struct Partial {
    id: String,
    #[serde(default)]
    code: Option<String>,
}

#[derive(Deserialize)]
struct Deleted {
    channel: String,
    #[serde(rename = "emoteId")]
    emote_id: String,
}

fn change(name: &str, data: Value) -> Option<BttvEmotesChanged> {
    let (channel, change) = match name {
        "emote_create" => {
            let Created { channel, emote } = logged(serde_json::from_value(data))?;
            let emote = EmoteEntry::from(emote);
            (channel, BttvChange::Added { emote })
        }
        "emote_update" => {
            let Updated { channel, emote } = logged(serde_json::from_value(data))?;
            let name = emote.code?;
            let url = bttv_url(&emote.id);
            (channel, BttvChange::Renamed { url, name })
        }
        "emote_delete" => {
            let Deleted { channel, emote_id } = logged(serde_json::from_value(data))?;
            let url = bttv_url(&emote_id);
            (channel, BttvChange::Removed { url })
        }
        _ => return None,
    };
    let broadcaster_id = channel.strip_prefix("twitch:")?.into();
    Some(BttvEmotesChanged {
        broadcaster_id,
        change,
    })
}

#[derive(Deserialize)]
struct Lookup {
    #[serde(rename = "providerId")]
    provider_id: UserId,
    #[serde(default)]
    pro: bool,
    #[serde(default)]
    emotes: Vec<BttvEmote>,
    #[serde(default)]
    badge: Option<ProBadge>,
    #[serde(default, rename = "usernameEffect")]
    name_effect: Option<String>,
    #[serde(default, rename = "usernameFont")]
    name_font: Option<String>,
}

#[derive(Deserialize)]
struct ProBadge {
    #[serde(default)]
    url: Option<String>,
}

fn user(data: Value) -> Option<BttvUserUpdated> {
    let lookup: Lookup = logged(serde_json::from_value(data))?;
    let emotes: Vec<_> = if lookup.pro {
        lookup.emotes.into_iter().map(EmoteEntry::from).collect()
    } else {
        Vec::new()
    };
    let badge_url = lookup.badge.and_then(|b| b.url);
    let (name_effect, name_font) = (lookup.name_effect, lookup.name_font);
    if emotes.is_empty() && badge_url.is_none() && name_effect.is_none() && name_font.is_none() {
        return None;
    }
    Some(BttvUserUpdated {
        user_id: lookup.provider_id,
        emotes,
        badge_url,
        name_effect,
        name_font,
    })
}

fn logged<T>(parsed: serde_json::Result<T>) -> Option<T> {
    parsed
        .inspect_err(|e| log::warn!("bttv frame unreadable: {e}"))
        .ok()
}

#[cfg(test)]
mod tests {
    use super::{broadcast_me, change, user};
    use serde_json::{json, Value};

    fn changed(name: &str, data: Value) -> Option<Value> {
        change(name, data).map(|c| serde_json::to_value(c).unwrap())
    }

    #[test]
    fn reads_added_renamed_and_removed_emotes() {
        assert_eq!(
            changed(
                "emote_create",
                json!({ "channel": "twitch:1", "emote": { "id": "e1", "code": "Pog", "animated": false } }),
            ),
            Some(json!({
                "broadcasterId": "1",
                "change": { "kind": "added", "emote": { "name": "Pog", "url": "https://cdn.betterttv.net/emote/e1/1x", "overlay": false } },
            }))
        );
        assert_eq!(
            changed(
                "emote_update",
                json!({ "channel": "twitch:1", "emote": { "id": "e1", "code": "PogU" } }),
            ),
            Some(json!({
                "broadcasterId": "1",
                "change": { "kind": "renamed", "url": "https://cdn.betterttv.net/emote/e1/1x", "name": "PogU" },
            }))
        );
        assert_eq!(
            changed(
                "emote_delete",
                json!({ "channel": "twitch:1", "emoteId": "e1" }),
            ),
            Some(json!({
                "broadcasterId": "1",
                "change": { "kind": "removed", "url": "https://cdn.betterttv.net/emote/e1/1x" },
            }))
        );
    }

    #[test]
    fn ignores_updates_without_a_name_other_events_and_other_sites() {
        let update = json!({ "channel": "twitch:1", "emote": { "id": "e1", "animated": true } });
        assert_eq!(changed("emote_update", update), None);
        assert_eq!(changed("lookup_user", json!({ "name": "viewer1" })), None);
        let youtube = json!({ "channel": "youtube:1", "emoteId": "e1" });
        assert_eq!(changed("emote_delete", youtube), None);
    }

    #[test]
    fn reads_a_pro_user_s_personal_emotes_and_badge() {
        let pro = json!({
            "providerId": "7",
            "pro": true,
            "emotes": [{ "id": "p1", "code": "MyPog", "animated": false }],
            "badge": { "url": "https://cdn.betterttv.net/badges/pro.svg", "startedAt": "2024-01-01" },
            "usernameEffect": "glow",
        });
        assert_eq!(
            serde_json::to_value(user(pro).unwrap()).unwrap(),
            json!({
                "userId": "7",
                "emotes": [{ "name": "MyPog", "url": "https://cdn.betterttv.net/emote/p1/1x", "overlay": false }],
                "badgeUrl": "https://cdn.betterttv.net/badges/pro.svg",
                "nameEffect": "glow",
                "nameFont": null,
            })
        );
        let lapsed =
            json!({ "providerId": "7", "pro": false, "emotes": [{ "id": "p1", "code": "MyPog" }] });
        assert!(user(lapsed).is_none());
    }

    #[test]
    fn announces_the_viewer_in_a_channel() {
        let text = broadcast_me(&"1".into(), &"7".into());
        assert_eq!(
            serde_json::from_str::<Value>(&text).unwrap(),
            json!({
                "name": "broadcast_me",
                "data": { "provider": "twitch", "providerId": "7", "channel": "twitch:1" },
            })
        );
    }
}
