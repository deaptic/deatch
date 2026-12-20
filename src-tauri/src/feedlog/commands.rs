use super::{
    AppendParams, AroundParams, ChattedChannel, ChattedParams, FeedlogHit, FeedlogSearchParams,
    PageParams, RemoveParams,
};
use crate::platform::db;
use crate::platform::error::Result;
use crate::twitch::Twitch;
use tauri::State;

#[tauri::command]
#[specta::specta]
pub async fn feedlog_append(
    app: tauri::AppHandle,
    twitch: State<'_, Twitch>,
    params: AppendParams,
) -> Result<()> {
    db::run(app, twitch.viewer().await?, |db| super::append(db, params)).await
}

#[tauri::command]
#[specta::specta]
pub async fn feedlog_page(
    app: tauri::AppHandle,
    twitch: State<'_, Twitch>,
    params: PageParams,
) -> Result<Vec<String>> {
    db::run(app, twitch.viewer().await?, |db| super::page(db, params)).await
}

#[tauri::command]
#[specta::specta]
pub async fn feedlog_around(
    app: tauri::AppHandle,
    twitch: State<'_, Twitch>,
    params: AroundParams,
) -> Result<Option<Vec<String>>> {
    db::run(app, twitch.viewer().await?, |db| super::around(db, params)).await
}

#[tauri::command]
#[specta::specta]
pub async fn feedlog_search(
    app: tauri::AppHandle,
    twitch: State<'_, Twitch>,
    params: FeedlogSearchParams,
) -> Result<Vec<FeedlogHit>> {
    db::run(app, twitch.viewer().await?, |db| super::search(db, params)).await
}

#[tauri::command]
#[specta::specta]
pub async fn feedlog_chatted_channels(
    app: tauri::AppHandle,
    twitch: State<'_, Twitch>,
    params: ChattedParams,
) -> Result<Vec<ChattedChannel>> {
    let viewer = twitch.viewer().await?;
    let me = viewer.clone();
    db::run(app, viewer, move |db| {
        super::chatted_channels(db, &me, params)
    })
    .await
}

#[tauri::command]
#[specta::specta]
pub async fn feedlog_remove(
    app: tauri::AppHandle,
    twitch: State<'_, Twitch>,
    params: RemoveParams,
) -> Result<()> {
    db::run(app, twitch.viewer().await?, |db| super::remove(db, params)).await
}

#[tauri::command]
#[specta::specta]
pub async fn feedlog_clear(app: tauri::AppHandle, twitch: State<'_, Twitch>) -> Result<()> {
    db::run(app, twitch.viewer().await?, |db| super::clear(db)).await
}
