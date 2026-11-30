use serde::Deserialize;
use serde_json::{json, Value};

use super::dto::{bttv_url, BttvEmote, EmoteEntry};
use super::events::{BttvChange, BttvEmotesChanged, BttvReconnected};
use crate::platform::emit::emit;
use crate::platform::subscriptions::Feed;
use crate::twitch::client::ids::UserId;

pub struct Bttv;

impl Feed for Bttv {
    type Topic = UserId;
    const NAME: &'static str = "bttv";
    const URL: &'static str = "wss://sockets.betterttv.net/ws";

    fn join(topic: &UserId) -> String {
        request("join_channel", topic)
    }

    fn leave(topic: &UserId) -> String {
        request("part_channel", topic)
    }

    fn receive(app: &tauri::AppHandle, text: &str) {
        if let Some(changed) = parse(text) {
            emit(app, changed);
        }
    }

    fn reconnected(app: &tauri::AppHandle) {
        emit(app, BttvReconnected);
    }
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

fn parse(text: &str) -> Option<BttvEmotesChanged> {
    let Frame { name, data } = logged(serde_json::from_str(text))?;
    let (channel, change) = match name.as_str() {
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

fn logged<T>(parsed: serde_json::Result<T>) -> Option<T> {
    parsed
        .inspect_err(|e| log::warn!("bttv frame unreadable: {e}"))
        .ok()
}

#[cfg(test)]
mod tests {
    use super::parse;
    use serde_json::{json, Value};

    fn changed(name: &str, data: Value) -> Option<Value> {
        let text = json!({ "name": name, "data": data }).to_string();
        parse(&text).map(|c| serde_json::to_value(c).unwrap())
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
        assert!(parse("not json").is_none());
    }
}
