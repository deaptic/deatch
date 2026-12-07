pub mod commands;

use std::collections::HashMap;

use serde::{Deserialize, Serialize};
use winreg::enums::HKEY_LOCAL_MACHINE;
use winreg::RegKey;

use crate::platform::cloud::{os_version, CLOUD_URL};
use crate::platform::error::Result;
use crate::platform::http;

const MAX_LABELS: usize = 100;
const MAX_NAME: usize = 60;
const MAX_TEXT: usize = 24;
const MAX_NUMBER: f64 = 1_000_000.0;
const MAX_COUNT: u8 = 99;

type Numbers = HashMap<String, f64>;
type Labeled<T> = HashMap<String, HashMap<String, T>>;

#[derive(Deserialize, Serialize, specta::Type)]
pub struct PingInfo {
    pub day: String,
}

#[derive(Deserialize, specta::Type)]
pub struct ClientParams {
    pub language: String,
    pub twitch_status: String,
    pub months_since_install: u8,
}

#[derive(Deserialize, Serialize, Default, specta::Type)]
pub struct Metrics {
    #[serde(default)]
    pub counter: Numbers,
    #[serde(default)]
    pub quantity: Numbers,
    #[serde(default)]
    pub boolean: HashMap<String, bool>,
    #[serde(default)]
    pub labeled_counter: Labeled<f64>,
    #[serde(default)]
    pub labeled_quantity: Labeled<f64>,
    #[serde(default)]
    pub labeled_string: Labeled<String>,
}

#[derive(Deserialize, specta::Type)]
pub struct UsageParams {
    pub ping: PingInfo,
    pub client: ClientParams,
    pub metrics: Metrics,
}

#[derive(Serialize)]
struct Client<'a> {
    app_version: &'static str,
    windows: String,
    language: &'a str,
    twitch_status: &'a str,
    months_since_install: u8,
}

#[derive(Serialize)]
struct Ping<'a> {
    ping: &'a PingInfo,
    client: Client<'a>,
    metrics: Metrics,
}

fn plain(text: &str, max: usize, extra: &str) -> bool {
    (1..=max).contains(&text.len())
        && text
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || extra.contains(c))
}

fn is_name(name: &str) -> bool {
    plain(name, MAX_NAME, "._-")
}

fn is_day(day: &str) -> bool {
    day.len() == 10
        && day.char_indices().all(|(i, c)| {
            if i == 4 || i == 7 {
                c == '-'
            } else {
                c.is_ascii_digit()
            }
        })
}

fn number(value: f64) -> Option<f64> {
    value.is_finite().then(|| value.clamp(0.0, MAX_NUMBER))
}

fn numbers(map: &Numbers) -> Numbers {
    map.iter()
        .filter(|(name, _)| is_name(name))
        .filter_map(|(name, value)| Some((name.clone(), number(*value)?)))
        .take(MAX_LABELS)
        .collect()
}

fn labeled<T, F>(map: &Labeled<T>, keep: F) -> Labeled<T>
where
    F: Fn(&T) -> Option<T>,
{
    map.iter()
        .filter(|(name, _)| is_name(name))
        .map(|(name, labels)| {
            let kept = labels
                .iter()
                .filter(|(label, _)| is_name(label))
                .filter_map(|(label, value)| Some((label.clone(), keep(value)?)))
                .take(MAX_LABELS)
                .collect();
            (name.clone(), kept)
        })
        .collect()
}

fn clean(metrics: &Metrics) -> Metrics {
    Metrics {
        counter: numbers(&metrics.counter),
        quantity: numbers(&metrics.quantity),
        boolean: metrics
            .boolean
            .iter()
            .filter(|(name, _)| is_name(name))
            .map(|(name, value)| (name.clone(), *value))
            .collect(),
        labeled_counter: labeled(&metrics.labeled_counter, |v| number(*v)),
        labeled_quantity: labeled(&metrics.labeled_quantity, |v| number(*v)),
        labeled_string: labeled(&metrics.labeled_string, |v| {
            plain(v, MAX_TEXT, "._+:-").then(|| v.clone())
        }),
    }
}

const SHUTDOWN_KEY: &str = r"SYSTEM\CurrentControlSet\Control\Windows";
const FILETIME_TICKS_PER_MS: u64 = 10_000;
const FILETIME_TO_UNIX_MS: u64 = 11_644_473_600_000;

pub fn last_shutdown() -> Option<u64> {
    let key = RegKey::predef(HKEY_LOCAL_MACHINE)
        .open_subkey(SHUTDOWN_KEY)
        .ok()?;
    unix_ms(&key.get_raw_value("ShutdownTime").ok()?.bytes)
}

fn unix_ms(filetime: &[u8]) -> Option<u64> {
    let ticks = u64::from_le_bytes(filetime.try_into().ok()?);
    (ticks / FILETIME_TICKS_PER_MS).checked_sub(FILETIME_TO_UNIX_MS)
}

pub async fn ping(client: &reqwest::Client, params: &UsageParams) -> Result<()> {
    if cfg!(debug_assertions) || !is_day(&params.ping.day) {
        return Ok(());
    }
    let url = http::url(CLOUD_URL, &["v1", "usage"])?;
    let c = &params.client;
    let ping = Ping {
        ping: &params.ping,
        client: Client {
            app_version: env!("CARGO_PKG_VERSION"),
            windows: os_version(),
            language: if plain(&c.language, 16, "-") {
                &c.language
            } else {
                "unknown"
            },
            twitch_status: match c.twitch_status.as_str() {
                "affiliate" => "affiliate",
                "partner" => "partner",
                _ => "none",
            },
            months_since_install: c.months_since_install.min(MAX_COUNT),
        },
        metrics: clean(&params.metrics),
    };
    client
        .post(url)
        .json(&ping)
        .send()
        .await?
        .error_for_status()?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{clean, is_day, unix_ms, Metrics};
    use std::collections::HashMap;

    #[test]
    fn reads_the_shutdown_time_windows_stores() {
        let filetime = 133_778_304_000_000_000_u64.to_le_bytes();
        assert_eq!(unix_ms(&filetime), Some(1_733_356_800_000));
        assert_eq!(unix_ms(&[1, 2, 3]), None);
    }

    #[test]
    fn only_plain_names_and_safe_values_are_sent() {
        let mut metrics = Metrics::default();
        metrics.counter.insert("chat.messages_sent".into(), 37.0);
        metrics.counter.insert("bad name!".into(), 1.0);
        metrics
            .quantity
            .insert("engagement.active_minutes".into(), f64::NAN);
        metrics.labeled_string.insert(
            "settings.changed".into(),
            HashMap::from([
                ("feed.density".into(), "comfortable".into()),
                ("feed.keywords".into(), "changed:4".into()),
                ("odd".into(), "has spaces".into()),
            ]),
        );
        let sent = clean(&metrics);
        assert_eq!(sent.counter.len(), 1);
        assert!(sent.quantity.is_empty());
        let settings = &sent.labeled_string["settings.changed"];
        assert_eq!(settings.len(), 2);
        assert_eq!(settings["feed.keywords"], "changed:4");
    }

    #[test]
    fn days_must_look_like_dates() {
        assert!(is_day("2026-12-01"));
        assert!(!is_day("2026-1-01"));
    }
}
