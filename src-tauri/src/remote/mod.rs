pub mod commands;

use serde::{Deserialize, Serialize};

use crate::platform::cloud::CLOUD_URL;
use crate::platform::error::{Error, Result};
use crate::platform::http::{get_json, url};
use reqwest::StatusCode;

const MAX_NOTICE: usize = 300;
const MAX_NOTICE_ID: usize = 64;

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq, Debug, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum RemoteSwitch {
    SevenTv,
    BetterTtv,
    FrankerFaceZ,
    ErrorReports,
    UsageStats,
}

#[derive(Serialize, Deserialize, specta::Type, Debug, PartialEq)]
pub struct RemoteNotice {
    pub id: String,
    pub en: String,
}

#[derive(Serialize, Deserialize, specta::Type, Default, Debug, PartialEq)]
pub struct UpdateRule {
    pub paused: bool,
}

#[derive(Serialize, Deserialize, specta::Type, Default, Debug, PartialEq)]
pub struct RemoteConfig {
    pub off: Vec<RemoteSwitch>,
    pub notice: Option<RemoteNotice>,
    pub update: UpdateRule,
}

#[derive(Deserialize, Default)]
struct RawConfig {
    #[serde(default)]
    off: Vec<serde_json::Value>,
    #[serde(default)]
    notice: Option<RawNotice>,
    #[serde(default)]
    update: serde_json::Value,
}

#[derive(Deserialize)]
struct RawNotice {
    id: String,
    en: String,
}

fn short(text: &str, max: usize) -> Option<String> {
    let text = text.trim();
    (!text.is_empty() && text.chars().count() <= max).then(|| text.to_string())
}

impl From<RawConfig> for RemoteConfig {
    fn from(raw: RawConfig) -> Self {
        Self {
            off: raw
                .off
                .into_iter()
                .filter_map(|value| serde_json::from_value(value).ok())
                .collect(),
            notice: raw.notice.and_then(|n| {
                Some(RemoteNotice {
                    id: short(&n.id, MAX_NOTICE_ID)?,
                    en: short(&n.en, MAX_NOTICE)?,
                })
            }),
            update: update_rule(&raw.update),
        }
    }
}

fn update_rule(raw: &serde_json::Value) -> UpdateRule {
    UpdateRule {
        paused: raw["paused"].as_bool().unwrap_or(false),
    }
}

pub async fn config(http: &reqwest::Client) -> Result<RemoteConfig> {
    let raw: RawConfig = get_json(http, url(CLOUD_URL, &["v1", "config"])?).await?;
    Ok(raw.into())
}

pub async fn save(http: &reqwest::Client, token: &str, config: &RemoteConfig) -> Result<()> {
    let response = http
        .put(url(CLOUD_URL, &["v1", "config"])?)
        .bearer_auth(token)
        .json(config)
        .send()
        .await?;
    saved(response.status())
}

fn saved(status: StatusCode) -> Result<()> {
    match status {
        s if s.is_success() => Ok(()),
        StatusCode::UNAUTHORIZED | StatusCode::FORBIDDEN => {
            Err(Error::Auth("not allowed to change remote settings".into()))
        }
        StatusCode::TOO_MANY_REQUESTS => Err(Error::RateLimited),
        s => Err(Error::Unavailable(format!(
            "remote settings not saved: {s}"
        ))),
    }
}

#[cfg(test)]
mod tests {
    use super::{saved, RawConfig, RemoteConfig, RemoteNotice, RemoteSwitch, UpdateRule};
    use crate::platform::error::Error;
    use reqwest::StatusCode;

    #[test]
    fn a_refused_save_says_it_was_not_allowed() {
        assert!(saved(StatusCode::NO_CONTENT).is_ok());
        assert!(matches!(saved(StatusCode::FORBIDDEN), Err(Error::Auth(_))));
        assert!(matches!(
            saved(StatusCode::UNAUTHORIZED),
            Err(Error::Auth(_))
        ));
        assert!(matches!(
            saved(StatusCode::BAD_REQUEST),
            Err(Error::Unavailable(_))
        ));
    }

    fn parse(json: &str) -> RemoteConfig {
        serde_json::from_str::<RawConfig>(json).unwrap().into()
    }

    #[test]
    fn keeps_known_switches_and_a_valid_notice() {
        assert_eq!(
            parse(
                r#"{"off":["sevenTv","somethingNew",3],"notice":{"id":"n1","en":" 7TV is down "}}"#
            ),
            RemoteConfig {
                off: vec![RemoteSwitch::SevenTv],
                notice: Some(RemoteNotice {
                    id: "n1".into(),
                    en: "7TV is down".into(),
                }),
                update: UpdateRule::default(),
            }
        );
    }

    #[test]
    fn drops_an_empty_or_overlong_notice() {
        let long = "a".repeat(301);
        assert_eq!(
            parse(&format!(r#"{{"notice":{{"id":"n","en":"{long}"}}}}"#)).notice,
            None
        );
        assert_eq!(parse(r#"{"notice":{"id":"","en":"x"}}"#).notice, None);
        assert_eq!(parse("{}"), RemoteConfig::default());
    }

    #[test]
    fn reads_the_pause_and_ignores_odd_values() {
        assert!(parse(r#"{"update":{"paused":true}}"#).update.paused);
        assert!(!parse(r#"{"update":{"paused":"yes"}}"#).update.paused);
    }
}
