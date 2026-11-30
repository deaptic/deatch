pub mod commands;

use crate::platform::cloud::CLOUD_URL;
use crate::platform::error::{Error, Result};
use crate::platform::http;
use crate::twitch::client::ids::UserId;
use reqwest::StatusCode;
use serde::{Deserialize, Serialize};
use sysinfo::System;

#[derive(Clone, Copy, Deserialize, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum FeedbackKind {
    Bug,
    Feature,
    Other,
}

#[derive(Deserialize, Serialize, specta::Type)]
pub struct FeedbackSender {
    pub id: UserId,
    pub login: String,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SendFeedbackParams {
    pub kind: FeedbackKind,
    pub message: String,
    pub language: String,
    #[serde(default)]
    pub page: Option<String>,
    #[serde(default)]
    pub sender: Option<FeedbackSender>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Payload<'a> {
    kind: FeedbackKind,
    message: &'a str,
    app_version: &'static str,
    os: String,
    language: &'a str,
    page: Option<&'a str>,
    sender: Option<&'a FeedbackSender>,
}

pub async fn send(http: &reqwest::Client, params: SendFeedbackParams) -> Result<()> {
    let url = http::url(CLOUD_URL, &["v1", "feedback"])?;
    let payload = Payload {
        kind: params.kind,
        message: &params.message,
        app_version: env!("CARGO_PKG_VERSION"),
        os: System::long_os_version().unwrap_or_else(|_| "Windows".into()),
        language: &params.language,
        page: params.page.as_deref(),
        sender: params.sender.as_ref(),
    };
    let response = http.post(url).json(&payload).send().await?;
    outcome(response.status())
}

fn outcome(status: StatusCode) -> Result<()> {
    match status {
        s if s.is_success() => Ok(()),
        StatusCode::TOO_MANY_REQUESTS => Err(Error::RateLimited),
        s => Err(Error::Unavailable(format!(
            "feedback was not accepted: {s}"
        ))),
    }
}

#[cfg(test)]
mod tests {
    use super::outcome;
    use crate::platform::error::Error;
    use reqwest::StatusCode;

    #[test]
    fn maps_worker_answers_to_results() {
        assert!(outcome(StatusCode::NO_CONTENT).is_ok());
        assert!(matches!(
            outcome(StatusCode::TOO_MANY_REQUESTS),
            Err(Error::RateLimited)
        ));
        assert!(matches!(
            outcome(StatusCode::BAD_GATEWAY),
            Err(Error::Unavailable(_))
        ));
        assert!(matches!(
            outcome(StatusCode::BAD_REQUEST),
            Err(Error::Unavailable(_))
        ));
    }
}
