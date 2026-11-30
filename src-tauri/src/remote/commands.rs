use super::RemoteConfig;
use crate::platform::error::Result;
use tauri::State;

#[tauri::command]
#[specta::specta]
pub async fn remote_get_config(http: State<'_, reqwest::Client>) -> Result<RemoteConfig> {
    super::config(&http).await
}
