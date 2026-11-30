use super::SendFeedbackParams;
use crate::platform::error::Result;
use tauri::State;

#[tauri::command]
#[specta::specta]
pub async fn send_feedback(
    http: State<'_, reqwest::Client>,
    params: SendFeedbackParams,
) -> Result<()> {
    super::send(&http, params).await
}
