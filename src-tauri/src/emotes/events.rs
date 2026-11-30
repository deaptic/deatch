use super::dto::EmoteEntry;
use crate::twitch::client::ids::{SevenTvEmoteSetId, SevenTvUserId, UserId};
use serde::Serialize;

#[derive(Serialize, Clone, specta::Type, tauri_specta::Event)]
pub struct EmoteSetUpdated {
    pub id: SevenTvEmoteSetId,
    pub actor: Option<String>,
    pub added: Vec<EmoteEntry>,
    pub removed: Vec<String>,
    pub renamed: Vec<Rename>,
}

#[derive(Serialize, Clone, specta::Type)]
pub struct Rename {
    pub from: String,
    pub to: String,
}

#[derive(Serialize, Clone, specta::Type, tauri_specta::Event)]
pub struct SevenTvReconnected;

#[derive(Serialize, Clone, specta::Type, tauri_specta::Event)]
#[serde(rename_all = "camelCase")]
pub struct BttvEmotesChanged {
    pub broadcaster_id: UserId,
    pub change: BttvChange,
}

#[derive(Serialize, Clone, specta::Type)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum BttvChange {
    Added { emote: EmoteEntry },
    Renamed { url: String, name: String },
    Removed { url: String },
}

#[derive(Serialize, Clone, specta::Type, tauri_specta::Event)]
pub struct BttvReconnected;

#[derive(Serialize, Clone, specta::Type, tauri_specta::Event)]
#[serde(rename_all = "camelCase")]
pub struct BttvUserUpdated {
    pub user_id: UserId,
    pub emotes: Vec<EmoteEntry>,
    pub badge_url: Option<String>,
    pub name_effect: Option<String>,
    pub name_font: Option<String>,
}

#[derive(Serialize, Clone, specta::Type, tauri_specta::Event)]
#[serde(rename_all = "camelCase")]
pub struct EmoteSetSwitched {
    pub user_id: SevenTvUserId,
    pub name: Option<String>,
    pub actor: Option<String>,
}

#[derive(Serialize, Clone, specta::Type)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum SevenTvCosmetic {
    Badge {
        id: String,
        title: String,
        url: String,
    },
    Paint {
        id: String,
        style: SevenTvPaint,
    },
}

#[derive(Serialize, Clone, specta::Type)]
pub struct SevenTvPaint {
    pub background: String,
    pub position: String,
    pub size: String,
    pub repeat: String,
    pub shadow: Option<String>,
}

#[derive(Serialize, Clone, specta::Type, tauri_specta::Event)]
pub struct SevenTvCosmeticCreated {
    pub cosmetic: SevenTvCosmetic,
}

#[derive(Serialize, Clone, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum SevenTvEntitlementKind {
    Badge,
    Paint,
    EmoteSet,
}

#[derive(Serialize, Clone, specta::Type, tauri_specta::Event)]
#[serde(rename_all = "camelCase")]
pub struct SevenTvEntitlement {
    pub user_id: UserId,
    pub kind: SevenTvEntitlementKind,
    pub ref_id: String,
    pub granted: bool,
}
