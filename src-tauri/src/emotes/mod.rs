mod bttv;
pub mod bttv_events;
pub mod commands;
pub mod dto;
pub mod events;
mod ffz;
mod seventv;
pub mod seventv_events;

use crate::twitch::client::ids::{SevenTvEmoteSetId, UserId};
use serde::Deserialize;

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct BroadcasterLoginParams {
    pub broadcaster_login: String,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct EmoteSetParams {
    pub emote_set_id: SevenTvEmoteSetId,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct BroadcastMeParams {
    pub broadcaster_id: UserId,
    pub user_id: UserId,
}
