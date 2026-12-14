use super::dto::{FetchedPage, SavedFollowersPage};
use super::{FetchFollowersPageParams, FinishFollowersSaveParams, SavedFollowersParams};
use crate::platform::db;
use crate::platform::error::Result;
use crate::twitch::follow_history;
use crate::twitch::Twitch;
use tauri::State;

#[tauri::command]
#[specta::specta]
pub async fn followers_save_page(
    app: tauri::AppHandle,
    twitch: State<'_, Twitch>,
    params: FetchFollowersPageParams,
) -> Result<FetchedPage> {
    let page = follow_history::fetch_page(&twitch.authed().await?, params.cursor).await?;
    db::run(app, twitch.viewer().await?, move |db| {
        follow_history::save_page(db, params.started_at, page)
    })
    .await
}

#[tauri::command]
#[specta::specta]
pub async fn followers_save_finish(
    app: tauri::AppHandle,
    twitch: State<'_, Twitch>,
    params: FinishFollowersSaveParams,
) -> Result<()> {
    db::run(app, twitch.viewer().await?, move |db| {
        follow_history::finish(db, params.started_at)
    })
    .await
}

#[tauri::command]
#[specta::specta]
pub async fn followers_saved(
    app: tauri::AppHandle,
    twitch: State<'_, Twitch>,
    params: SavedFollowersParams,
) -> Result<SavedFollowersPage> {
    db::run(app, twitch.viewer().await?, move |db| {
        follow_history::saved(db, &params)
    })
    .await
}

#[tauri::command]
#[specta::specta]
pub async fn followers_clear(app: tauri::AppHandle, twitch: State<'_, Twitch>) -> Result<()> {
    db::run(app, twitch.viewer().await?, follow_history::clear).await
}
