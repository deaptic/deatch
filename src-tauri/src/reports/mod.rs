pub mod commands;
mod scrub;

use std::collections::HashSet;
use std::sync::OnceLock;

use serde::{Deserialize, Serialize};
use tokio::sync::mpsc::{unbounded_channel, UnboundedReceiver, UnboundedSender};

use crate::platform::cloud::{os_version, CLOUD_URL};
use crate::platform::error::Result;
use crate::platform::http;

const MAX_PER_SESSION: usize = 20;
const UPDATER_TARGET: &str = "tauri_plugin_updater";

struct Captured {
    source: String,
    message: String,
    location: Option<String>,
    page: Option<String>,
}

enum Event {
    Captured(Captured),
    Enabled(bool),
    Page(String),
}

static SINK: OnceLock<UnboundedSender<Event>> = OnceLock::new();

#[derive(Deserialize, specta::Type)]
pub struct ReportsParams {
    pub enabled: bool,
}

#[derive(Deserialize, specta::Type)]
pub struct ReportsPageParams {
    pub page: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Report<'a> {
    fingerprint: &'a str,
    source: &'a str,
    message: &'a str,
    location: Option<&'a str>,
    page: Option<&'a str>,
    app_version: &'static str,
    os: &'a str,
}

pub fn set_enabled(enabled: bool) {
    if let Some(sink) = SINK.get() {
        let _ = sink.send(Event::Enabled(enabled));
    }
}

pub fn set_page(page: String) {
    if !scrub::is_page(&page) {
        return;
    }
    if let Some(sink) = SINK.get() {
        let _ = sink.send(Event::Page(page));
    }
}

pub fn capture(record: &log::Record) {
    let target = record.target();
    if target.starts_with(module_path!()) || target.starts_with(UPDATER_TARGET) {
        return;
    }
    if let Some(sink) = SINK.get() {
        let source = scrub::source(record.target());
        let location = record
            .file()
            .filter(|_| source != scrub::WEBVIEW)
            .map(|file| scrub::location(file, record.line().unwrap_or(0)));
        let _ = sink.send(Event::Captured(Captured {
            source,
            message: scrub::without_log_prefix(&record.args().to_string(), record.level()),
            location,
            page: None,
        }));
    }
}

pub fn spawn(http: reqwest::Client) {
    if cfg!(debug_assertions) {
        return;
    }
    let (tx, rx) = unbounded_channel();
    if SINK.set(tx).is_ok() {
        tauri::async_runtime::spawn(run(http, rx));
    }
    let previous = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        log::error!(target: "panic", "{info}");
        previous(info);
    }));
}

async fn run(http: reqwest::Client, mut rx: UnboundedReceiver<Event>) {
    let os = os_version();
    let mut enabled: Option<bool> = None;
    let mut waiting = Vec::new();
    let mut sent = HashSet::new();
    let mut page: Option<String> = None;
    while let Some(event) = rx.recv().await {
        let ready = match event {
            Event::Page(current) => {
                page = Some(current);
                continue;
            }
            Event::Enabled(on) => {
                enabled = Some(on);
                std::mem::take(&mut waiting)
            }
            Event::Captured(mut captured) => {
                captured.page.clone_from(&page);
                match enabled {
                    None => {
                        if waiting.len() < MAX_PER_SESSION {
                            waiting.push(captured);
                        }
                        continue;
                    }
                    Some(_) => vec![captured],
                }
            }
        };
        if enabled != Some(true) {
            continue;
        }
        for captured in ready {
            if sent.len() >= MAX_PER_SESSION {
                break;
            }
            report(&http, &os, &mut sent, captured).await;
        }
    }
}

async fn report(http: &reqwest::Client, os: &str, sent: &mut HashSet<String>, captured: Captured) {
    let source = scrub::scrub(&captured.source);
    let message = scrub::scrub(&captured.message);
    let place = captured.location.as_deref().unwrap_or(&source);
    let fingerprint = scrub::fingerprint(place, &message);
    if !sent.insert(fingerprint.clone()) {
        return;
    }
    let report = Report {
        fingerprint: &fingerprint,
        source: &source,
        message: &message,
        location: captured.location.as_deref(),
        page: captured.page.as_deref(),
        app_version: env!("CARGO_PKG_VERSION"),
        os,
    };
    if let Err(e) = send(http, &report).await {
        log::warn!("error report not sent: {e}");
    }
}

async fn send(client: &reqwest::Client, report: &Report<'_>) -> Result<()> {
    let url = http::url(CLOUD_URL, &["v1", "errors"])?;
    client
        .post(url)
        .json(report)
        .send()
        .await?
        .error_for_status()?;
    Ok(())
}
