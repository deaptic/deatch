pub mod commands;

use serde::{Deserialize, Serialize};

use crate::platform::cloud::CLOUD_URL;
use crate::platform::error::Result;
use crate::platform::http::{get_json, url};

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

#[derive(Serialize, specta::Type, Debug, PartialEq)]
pub struct RemoteNotice {
    pub id: String,
    pub en: String,
    pub fi: String,
}

#[derive(Serialize, specta::Type, Default, Debug, PartialEq)]
pub struct RemoteConfig {
    pub off: Vec<RemoteSwitch>,
    pub notice: Option<RemoteNotice>,
}

#[derive(Deserialize, Default)]
struct RawConfig {
    #[serde(default)]
    off: Vec<serde_json::Value>,
    #[serde(default)]
    notice: Option<RawNotice>,
}

#[derive(Deserialize)]
struct RawNotice {
    id: String,
    en: String,
    #[serde(default)]
    fi: Option<String>,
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
                let en = short(&n.en, MAX_NOTICE)?;
                Some(RemoteNotice {
                    id: short(&n.id, MAX_NOTICE_ID)?,
                    fi: n
                        .fi
                        .and_then(|fi| short(&fi, MAX_NOTICE))
                        .unwrap_or_else(|| en.clone()),
                    en,
                })
            }),
        }
    }
}

pub async fn config(http: &reqwest::Client) -> Result<RemoteConfig> {
    let raw: RawConfig = get_json(http, url(CLOUD_URL, &["v1", "config"])?).await?;
    Ok(raw.into())
}

#[cfg(test)]
mod tests {
    use super::{RawConfig, RemoteConfig, RemoteNotice, RemoteSwitch};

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
                    fi: "7TV is down".into(),
                }),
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
}
