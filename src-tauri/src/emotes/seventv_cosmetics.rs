use serde::Deserialize;
use serde_json::Value;

use super::events::{
    SevenTvCosmetic, SevenTvCosmeticCreated, SevenTvEntitlement, SevenTvEntitlementKind,
};
use crate::twitch::client::ids::UserId;

#[derive(Deserialize)]
struct Body<T> {
    object: T,
}

#[derive(Deserialize)]
#[serde(tag = "kind", content = "data", rename_all = "UPPERCASE")]
enum Cosmetic {
    Badge(Badge),
    #[serde(other)]
    Other,
}

#[derive(Deserialize)]
struct Badge {
    id: String,
    tooltip: String,
    host: Host,
}

#[derive(Deserialize)]
struct Host {
    url: String,
    #[serde(default)]
    files: Vec<File>,
}

#[derive(Deserialize)]
struct File {
    name: String,
}

#[derive(Deserialize)]
struct Entitlement {
    kind: String,
    ref_id: String,
    user: EntitledUser,
}

#[derive(Deserialize)]
struct EntitledUser {
    #[serde(default)]
    connections: Vec<Connection>,
}

#[derive(Deserialize)]
struct Connection {
    id: UserId,
    platform: String,
}

const PREFERRED_FILE: &str = "2x.webp";

fn image_url(host: &Host) -> Option<String> {
    let file = host
        .files
        .iter()
        .find(|f| f.name == PREFERRED_FILE)
        .or(host.files.first())?;
    Some(format!("https:{}/{}", host.url, file.name))
}

pub(super) fn cosmetic(body: Value) -> Option<SevenTvCosmeticCreated> {
    let Body { object } = serde_json::from_value::<Body<Cosmetic>>(body).ok()?;
    let cosmetic = match object {
        Cosmetic::Badge(badge) => SevenTvCosmetic::Badge {
            url: image_url(&badge.host)?,
            id: badge.id,
            title: badge.tooltip,
        },
        Cosmetic::Other => return None,
    };
    Some(SevenTvCosmeticCreated { cosmetic })
}

pub(super) fn entitlement(body: Value, granted: bool) -> Option<SevenTvEntitlement> {
    let Body { object } = serde_json::from_value::<Body<Entitlement>>(body).ok()?;
    let kind = match object.kind.as_str() {
        "BADGE" => SevenTvEntitlementKind::Badge,
        _ => return None,
    };
    let user_id = object
        .user
        .connections
        .into_iter()
        .find(|c| c.platform == "TWITCH")?
        .id;
    Some(SevenTvEntitlement {
        user_id,
        kind,
        ref_id: object.ref_id,
        granted,
    })
}

#[cfg(test)]
mod tests {
    use super::{cosmetic, entitlement};
    use serde_json::json;

    #[test]
    fn reads_a_badge_with_its_tooltip_and_image() {
        let body = json!({ "object": { "kind": "BADGE", "data": {
            "id": "b1",
            "tooltip": "7TV Subscriber",
            "host": { "url": "//cdn.7tv.app/badge/b1", "files": [{ "name": "1x.webp" }, { "name": "2x.webp" }] },
        } } });
        assert_eq!(
            serde_json::to_value(cosmetic(body).unwrap()).unwrap(),
            json!({ "cosmetic": {
                "kind": "badge",
                "id": "b1",
                "title": "7TV Subscriber",
                "url": "https://cdn.7tv.app/badge/b1/2x.webp",
            } })
        );
        let avatar = json!({ "object": { "kind": "AVATAR", "data": {} } });
        assert!(cosmetic(avatar).is_none());
    }

    #[test]
    fn reads_who_was_given_a_badge_by_their_twitch_id() {
        let body = json!({ "object": {
            "kind": "BADGE",
            "ref_id": "b1",
            "user": { "connections": [
                { "id": "8928844", "platform": "KICK" },
                { "id": "76928237", "platform": "TWITCH" },
            ] },
        } });
        assert_eq!(
            serde_json::to_value(entitlement(body, true).unwrap()).unwrap(),
            json!({ "userId": "76928237", "kind": "badge", "refId": "b1", "granted": true })
        );
        let kick_only = json!({ "object": {
            "kind": "BADGE",
            "ref_id": "b1",
            "user": { "connections": [{ "id": "1", "platform": "KICK" }] },
        } });
        assert!(entitlement(kick_only, true).is_none());
    }
}
