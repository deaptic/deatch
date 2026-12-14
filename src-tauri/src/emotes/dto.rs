use crate::twitch::client::ids::{SevenTvEmoteSetId, SevenTvUserId, UserId};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;

#[derive(Serialize, Clone, specta::Type)]
pub struct EmoteEntry {
    pub name: String,
    pub url: String,
    pub overlay: bool,
}

#[derive(Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct ChannelResult {
    pub emotes: Vec<EmoteEntry>,
    pub emote_set_id: Option<SevenTvEmoteSetId>,
    pub user_id: Option<SevenTvUserId>,
}

#[derive(Deserialize)]
pub(super) struct BttvEmote {
    id: String,
    code: String,
}

#[derive(Deserialize)]
pub(super) struct BttvChannelResponse {
    #[serde(rename = "channelEmotes", default)]
    pub(super) channel_emotes: Vec<BttvEmote>,
    #[serde(rename = "sharedEmotes", default)]
    pub(super) shared_emotes: Vec<BttvEmote>,
}

#[derive(Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct ExternalBadge {
    pub user_id: UserId,
    pub title: String,
    pub url: String,
}

#[derive(Deserialize)]
pub(super) struct BttvBadgedUser {
    #[serde(rename = "providerId")]
    provider_id: UserId,
    badge: BttvBadge,
}

#[derive(Deserialize)]
struct BttvBadge {
    description: String,
    svg: String,
}

impl From<BttvBadgedUser> for ExternalBadge {
    fn from(u: BttvBadgedUser) -> Self {
        Self {
            user_id: u.provider_id,
            title: u.badge.description,
            url: u.badge.svg,
        }
    }
}

pub(super) fn bttv_url(id: &str) -> String {
    format!("https://cdn.betterttv.net/emote/{id}/1x")
}

const BTTV_OVERLAYS: [&str; 8] = [
    "IceCold",
    "SoSnowy",
    "SantaHat",
    "TopHat",
    "CandyCane",
    "ReinDeer",
    "cvHazmat",
    "cvMask",
];

impl From<BttvEmote> for EmoteEntry {
    fn from(e: BttvEmote) -> Self {
        Self {
            url: bttv_url(&e.id),
            name: e.code,
            overlay: false,
        }
    }
}

impl BttvEmote {
    pub(super) fn into_global(self) -> EmoteEntry {
        let overlay = BTTV_OVERLAYS.contains(&self.code.as_str());
        EmoteEntry {
            overlay,
            ..self.into()
        }
    }
}

#[derive(Deserialize)]
struct FfzEmote {
    id: u64,
    name: String,
    #[serde(default)]
    animated: Option<Value>,
}

#[derive(Deserialize)]
struct FfzSet {
    emoticons: Vec<FfzEmote>,
}

#[derive(Deserialize)]
pub(super) struct FfzResponse {
    #[serde(default)]
    sets: HashMap<String, FfzSet>,
}

impl From<FfzResponse> for Vec<EmoteEntry> {
    fn from(response: FfzResponse) -> Self {
        response
            .sets
            .into_values()
            .flat_map(|s| s.emoticons)
            .map(|e| EmoteEntry {
                name: e.name,
                url: if e.animated.is_some() {
                    format!("https://cdn.frankerfacez.com/emote/{}/animated/1", e.id)
                } else {
                    format!("https://cdn.frankerfacez.com/emote/{}/1", e.id)
                },
                overlay: false,
            })
            .collect()
    }
}

const STV_ZERO_WIDTH: u32 = 1;

#[derive(Serialize, specta::Type)]
pub struct FfzRoomBadges {
    pub moderator: Option<String>,
    pub vip: Option<String>,
}

#[derive(Deserialize)]
pub(super) struct FfzRoomResponse {
    #[serde(default)]
    room: FfzRoom,
}

#[derive(Deserialize, Default)]
struct FfzRoom {
    #[serde(default)]
    mod_urls: Option<Value>,
    #[serde(default)]
    moderator_badge: Option<Value>,
    #[serde(default)]
    vip_badge: Option<Value>,
}

fn ffz_image(value: Option<Value>) -> Option<String> {
    match value? {
        Value::String(url) => Some(url),
        Value::Object(sizes) => ["2", "1", "4"]
            .into_iter()
            .find_map(|size| sizes.get(size)?.as_str().map(str::to_string)),
        _ => None,
    }
}

fn ffz_cdn(url: String) -> Option<String> {
    url.starts_with("https://cdn.frankerfacez.com/")
        .then_some(url)
}

impl From<FfzRoomResponse> for FfzRoomBadges {
    fn from(response: FfzRoomResponse) -> Self {
        let room = response.room;
        Self {
            moderator: ffz_image(room.mod_urls)
                .or_else(|| ffz_image(room.moderator_badge))
                .and_then(ffz_cdn),
            vip: ffz_image(room.vip_badge).and_then(ffz_cdn),
        }
    }
}

#[derive(Serialize, specta::Type)]
pub struct FfzBadge {
    pub id: u32,
    pub title: String,
    pub url: String,
}

#[derive(Serialize, specta::Type)]
pub struct FfzBadges {
    pub badges: Vec<FfzBadge>,
    pub users: HashMap<String, Vec<UserId>>,
}

#[derive(Deserialize)]
pub(super) struct FfzBadgesResponse {
    badges: Vec<FfzBadgeData>,
    users: HashMap<String, Vec<u64>>,
}

#[derive(Deserialize)]
struct FfzBadgeData {
    id: u32,
    title: String,
    #[serde(default)]
    urls: Option<Value>,
}

impl From<FfzBadgesResponse> for FfzBadges {
    fn from(response: FfzBadgesResponse) -> Self {
        Self {
            badges: response
                .badges
                .into_iter()
                .filter_map(|b| {
                    Some(FfzBadge {
                        url: ffz_image(b.urls).and_then(ffz_cdn)?,
                        id: b.id,
                        title: b.title,
                    })
                })
                .collect(),
            users: response
                .users
                .into_iter()
                .map(|(badge, ids)| {
                    let ids = ids.into_iter().map(|id| id.to_string().into()).collect();
                    (badge, ids)
                })
                .collect(),
        }
    }
}

#[derive(Deserialize)]
pub(super) struct StvEmote {
    id: String,
    pub(super) name: String,
    #[serde(default)]
    flags: u32,
}

#[derive(Deserialize)]
pub(super) struct StvGlobalResponse {
    pub(super) emotes: Vec<StvEmote>,
}

#[derive(Deserialize)]
struct StvEmoteSet {
    id: SevenTvEmoteSetId,
    #[serde(default)]
    emotes: Option<Vec<StvEmote>>,
}

#[derive(Deserialize)]
pub(super) struct StvChannelResponse {
    emote_set: Option<StvEmoteSet>,
    #[serde(default)]
    user: Option<StvUser>,
}

#[derive(Deserialize)]
struct StvUser {
    id: SevenTvUserId,
}

impl From<StvEmote> for EmoteEntry {
    fn from(e: StvEmote) -> Self {
        Self {
            url: format!("https://cdn.7tv.app/emote/{}/1x.webp", e.id),
            name: e.name,
            overlay: e.flags & STV_ZERO_WIDTH != 0,
        }
    }
}

impl From<StvChannelResponse> for ChannelResult {
    fn from(response: StvChannelResponse) -> Self {
        let user_id = response.user.map(|u| u.id);
        match response.emote_set {
            Some(set) => Self {
                emotes: set
                    .emotes
                    .into_iter()
                    .flatten()
                    .map(EmoteEntry::from)
                    .collect(),
                emote_set_id: Some(set.id),
                user_id,
            },
            None => Self {
                emotes: Vec::new(),
                emote_set_id: None,
                user_id,
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{
        BttvBadgedUser, BttvEmote, ChannelResult, EmoteEntry, ExternalBadge, FfzBadges,
        FfzBadgesResponse, FfzResponse, FfzRoomBadges, FfzRoomResponse, StvChannelResponse,
    };

    #[test]
    fn ffz_room_badges_prefer_the_sharper_image_and_stay_on_ffz() {
        let body = r#"{"room":{
            "moderator_badge":"https://cdn.frankerfacez.com/room-badge/mod/1",
            "mod_urls":{"1":"https://cdn.frankerfacez.com/m/1","2":"https://cdn.frankerfacez.com/m/2"},
            "vip_badge":{"1":"https://evil.example/v/1"}
        }}"#;
        let badges = FfzRoomBadges::from(serde_json::from_str::<FfzRoomResponse>(body).unwrap());
        assert_eq!(
            badges.moderator.as_deref(),
            Some("https://cdn.frankerfacez.com/m/2")
        );
        assert_eq!(badges.vip, None);
        let plain = r#"{"room":{"moderator_badge":null,"vip_badge":null}}"#;
        let none = FfzRoomBadges::from(serde_json::from_str::<FfzRoomResponse>(plain).unwrap());
        assert!(none.moderator.is_none() && none.vip.is_none());
    }

    #[test]
    fn ffz_badges_list_their_users_by_twitch_id() {
        let body = r#"{"badges":[{"id":3,"title":"FFZ Supporter","urls":{"1":"https://cdn.frankerfacez.com/badge/3/1","2":"https://cdn.frankerfacez.com/badge/3/2"}}],"users":{"3":[123,456]}}"#;
        let badges = FfzBadges::from(serde_json::from_str::<FfzBadgesResponse>(body).unwrap());
        assert_eq!(
            badges.badges[0].url,
            "https://cdn.frankerfacez.com/badge/3/2"
        );
        let ids: Vec<_> = badges.users["3"].iter().map(|id| id.as_str()).collect();
        assert_eq!(ids, ["123", "456"]);
    }

    #[test]
    fn animated_ffz_emotes_use_their_moving_image() {
        let body = r#"{"sets":{"1":{"emoticons":[
            {"id":7,"name":"Still","animated":null},
            {"id":8,"name":"Moving","animated":{"1":"https://cdn.frankerfacez.com/emote/8/animated/1"}}
        ]}}}"#;
        let response: FfzResponse = serde_json::from_str(body).unwrap();
        let mut urls: Vec<_> = Vec::<EmoteEntry>::from(response)
            .into_iter()
            .map(|e| e.url)
            .collect();
        urls.sort();
        assert_eq!(
            urls,
            [
                "https://cdn.frankerfacez.com/emote/7/1",
                "https://cdn.frankerfacez.com/emote/8/animated/1",
            ]
        );
    }

    #[test]
    fn missing_ffz_room_body_parses_as_no_emotes() {
        let response: FfzResponse =
            serde_json::from_str(r#"{"error":"Not Found","message":"No such room","status":404}"#)
                .unwrap();
        assert!(Vec::<EmoteEntry>::from(response).is_empty());
    }

    #[test]
    fn missing_ffz_room_body_parses_as_no_room_badges() {
        let response: FfzRoomResponse =
            serde_json::from_str(r#"{"error":"Not Found","message":"No such room","status":404}"#)
                .unwrap();
        let badges = FfzRoomBadges::from(response);
        assert!(badges.moderator.is_none() && badges.vip.is_none());
    }

    #[test]
    fn empty_seventv_set_parses_with_null_or_missing_emotes() {
        for body in [
            r#"{"emote_set":{"id":"s1","emotes":null}}"#,
            r#"{"emote_set":{"id":"s1"}}"#,
        ] {
            let response: StvChannelResponse = serde_json::from_str(body).unwrap();
            let result = ChannelResult::from(response);
            assert!(result.emotes.is_empty());
            assert_eq!(result.emote_set_id.unwrap().as_str(), "s1");
        }
    }

    #[test]
    fn bttv_badges_keep_the_twitch_id_title_and_image() {
        let body = r#"[{"id":"x","name":"viewer1","providerId":"123","badge":{"type":4,"description":"BetterTTV Translator","svg":"https://cdn.betterttv.net/badges/translator.svg"}}]"#;
        let users: Vec<BttvBadgedUser> = serde_json::from_str(body).unwrap();
        let badge = ExternalBadge::from(users.into_iter().next().unwrap());
        assert_eq!(badge.user_id.as_str(), "123");
        assert_eq!(badge.title, "BetterTTV Translator");
        assert!(badge.url.ends_with("translator.svg"));
    }

    #[test]
    fn marks_overlay_emotes() {
        let bttv = |code: &str| -> EmoteEntry {
            let emote: BttvEmote =
                serde_json::from_value(serde_json::json!({ "id": "e1", "code": code })).unwrap();
            emote.into_global()
        };
        assert!(bttv("cvHazmat").overlay);
        assert!(!bttv("Kappa").overlay);
        let channel: BttvEmote =
            serde_json::from_value(serde_json::json!({ "id": "e1", "code": "cvHazmat" })).unwrap();
        assert!(!EmoteEntry::from(channel).overlay);

        let set = r#"{"emote_set":{"id":"s1","emotes":[{"id":"a","name":"RainTime","flags":1},{"id":"b","name":"Pog"}]}}"#;
        let response: StvChannelResponse = serde_json::from_str(set).unwrap();
        let overlays: Vec<_> = ChannelResult::from(response)
            .emotes
            .into_iter()
            .map(|e| e.overlay)
            .collect();
        assert_eq!(overlays, [true, false]);
    }
}
