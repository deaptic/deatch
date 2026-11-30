use super::RemoteConfig;
use crate::platform::error::Result;
use crate::twitch::Twitch;
use tauri::State;

#[tauri::command]
#[specta::specta]
pub async fn remote_get_config(http: State<'_, reqwest::Client>) -> Result<RemoteConfig> {
    super::config(&http).await
}

#[tauri::command]
#[specta::specta]
pub async fn remote_save_config(
    http: State<'_, reqwest::Client>,
    twitch: State<'_, Twitch>,
    params: RemoteConfig,
) -> Result<()> {
    let authed = twitch.authed().await?;
    super::save(&http, authed.token.access_token.secret(), &params).await
}
