use super::{TranslateParams, Translation};
use crate::platform::error::Result;
use crate::twitch::Twitch;
use tauri::State;

#[tauri::command]
#[specta::specta]
pub async fn translate_message(
    http: State<'_, reqwest::Client>,
    twitch: State<'_, Twitch>,
    params: TranslateParams,
) -> Result<Translation> {
    let authed = twitch.authed().await?;
    super::translate(&http, authed.token.access_token.secret(), &params).await
}
