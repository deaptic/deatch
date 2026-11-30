use super::dto::{ChannelResult, EmoteEntry, ExternalBadge};
use super::{bttv, ffz, seventv};
use super::{bttv_events, BroadcastMeParams, BroadcasterLoginParams, EmoteSetParams};
use crate::platform::error::Result;
use crate::platform::subscriptions::{Op, Subscriptions};
use crate::twitch::client::ids::{SevenTvEmoteSetId, UserId};
use crate::twitch::client::params::BroadcasterParams;
use tauri::State;

#[tauri::command]
#[specta::specta]
pub async fn bttv_get_global_emotes(http: State<'_, reqwest::Client>) -> Result<Vec<EmoteEntry>> {
    bttv::get_global_emotes(&http).await
}

#[tauri::command]
#[specta::specta]
pub async fn bttv_get_channel_emotes(
    http: State<'_, reqwest::Client>,
    params: BroadcasterParams,
) -> Result<Vec<EmoteEntry>> {
    bttv::get_channel_emotes(&http, params.broadcaster_id).await
}

#[tauri::command]
#[specta::specta]
pub async fn bttv_get_badges(http: State<'_, reqwest::Client>) -> Result<Vec<ExternalBadge>> {
    bttv::get_badges(&http).await
}

#[tauri::command]
#[specta::specta]
pub async fn ffz_get_global_emotes(http: State<'_, reqwest::Client>) -> Result<Vec<EmoteEntry>> {
    ffz::get_global_emotes(&http).await
}

#[tauri::command]
#[specta::specta]
pub async fn ffz_get_channel_emotes(
    http: State<'_, reqwest::Client>,
    params: BroadcasterLoginParams,
) -> Result<Vec<EmoteEntry>> {
    ffz::get_channel_emotes(&http, params.broadcaster_login).await
}

#[tauri::command]
#[specta::specta]
pub async fn seventv_get_global_emotes(
    http: State<'_, reqwest::Client>,
) -> Result<Vec<EmoteEntry>> {
    seventv::get_global_emotes(&http).await
}

#[tauri::command]
#[specta::specta]
pub async fn seventv_get_channel_emotes(
    http: State<'_, reqwest::Client>,
    params: BroadcasterParams,
) -> Result<ChannelResult> {
    seventv::get_channel_emotes(&http, params.broadcaster_id).await
}

#[tauri::command]
#[specta::specta]
pub fn seventv_subscribe_emote_set(
    state: State<Subscriptions<SevenTvEmoteSetId>>,
    params: EmoteSetParams,
) -> Result<()> {
    state.request(Op::Join(params.emote_set_id))
}

#[tauri::command]
#[specta::specta]
pub fn seventv_unsubscribe_emote_set(
    state: State<Subscriptions<SevenTvEmoteSetId>>,
    params: EmoteSetParams,
) -> Result<()> {
    state.request(Op::Leave(params.emote_set_id))
}

#[tauri::command]
#[specta::specta]
pub fn bttv_join_channel(
    state: State<Subscriptions<UserId>>,
    params: BroadcasterParams,
) -> Result<()> {
    state.request(Op::Join(params.broadcaster_id))
}

#[tauri::command]
#[specta::specta]
pub fn bttv_leave_channel(
    state: State<Subscriptions<UserId>>,
    params: BroadcasterParams,
) -> Result<()> {
    state.request(Op::Leave(params.broadcaster_id))
}

#[tauri::command]
#[specta::specta]
pub fn bttv_broadcast_me(
    state: State<Subscriptions<UserId>>,
    params: BroadcastMeParams,
) -> Result<()> {
    state.request(Op::Send(bttv_events::broadcast_me(
        &params.broadcaster_id,
        &params.user_id,
    )))
}
