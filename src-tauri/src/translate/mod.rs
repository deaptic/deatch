pub mod commands;

use crate::platform::cloud::CLOUD_URL;
use crate::platform::error::{Error, Result};
use crate::platform::http;
use reqwest::StatusCode;
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize, specta::Type)]
pub struct TranslateParams {
    pub text: String,
    pub target: String,
}

#[derive(Deserialize, Serialize, specta::Type)]
pub struct Translation {
    pub from: String,
    pub text: String,
}

pub async fn translate(
    http: &reqwest::Client,
    token: &str,
    params: &TranslateParams,
) -> Result<Translation> {
    let response = http
        .post(http::url(CLOUD_URL, &["v1", "translate"])?)
        .bearer_auth(token)
        .json(params)
        .send()
        .await?;
    refused(response.status())?;
    Ok(response.json().await?)
}

fn refused(status: StatusCode) -> Result<()> {
    match status {
        s if s.is_success() => Ok(()),
        StatusCode::TOO_MANY_REQUESTS => Err(Error::RateLimited),
        StatusCode::UNAUTHORIZED | StatusCode::FORBIDDEN => {
            Err(Error::Auth("translation was not allowed".into()))
        }
        s => Err(Error::Unavailable(format!("translation failed: {s}"))),
    }
}

#[cfg(test)]
mod tests {
    use super::refused;
    use crate::platform::error::Error;
    use reqwest::StatusCode;

    #[test]
    fn maps_worker_answers_to_results() {
        assert!(refused(StatusCode::OK).is_ok());
        assert!(matches!(
            refused(StatusCode::TOO_MANY_REQUESTS),
            Err(Error::RateLimited)
        ));
        assert!(matches!(
            refused(StatusCode::UNAUTHORIZED),
            Err(Error::Auth(_))
        ));
        assert!(matches!(
            refused(StatusCode::BAD_GATEWAY),
            Err(Error::Unavailable(_))
        ));
    }
}
