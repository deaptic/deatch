use super::UsageParams;
use crate::platform::error::Result;
use tauri::State;

#[tauri::command]
#[specta::specta]
pub async fn usage_ping(http: State<'_, reqwest::Client>, params: UsageParams) -> Result<()> {
    super::ping(&http, &params).await
}

#[tauri::command]
#[specta::specta]
pub fn usage_last_shutdown() -> Result<Option<u64>> {
    Ok(super::last_shutdown())
}
