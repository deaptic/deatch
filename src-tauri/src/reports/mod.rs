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

struct Captured {
    source: String,
    message: String,
}

enum Event {
    Captured(Captured),
    Enabled(bool),
}

static SINK: OnceLock<UnboundedSender<Event>> = OnceLock::new();

#[derive(Deserialize, specta::Type)]
pub struct ReportsParams {
    pub enabled: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Report<'a> {
    fingerprint: &'a str,
    source: &'a str,
    message: &'a str,
    app_version: &'static str,
    os: &'a str,
}

pub fn set_enabled(enabled: bool) {
    if let Some(sink) = SINK.get() {
        let _ = sink.send(Event::Enabled(enabled));
    }
}

pub fn capture(record: &log::Record) {
    if record.target().starts_with(module_path!()) {
        return;
    }
    if let Some(sink) = SINK.get() {
        let _ = sink.send(Event::Captured(Captured {
            source: record.target().to_string(),
            message: record.args().to_string(),
        }));
    }
}

pub fn spawn(http: reqwest::Client) {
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
    while let Some(event) = rx.recv().await {
        let ready = match event {
            Event::Enabled(on) => {
                enabled = Some(on);
                std::mem::take(&mut waiting)
            }
            Event::Captured(captured) => match enabled {
                None => {
                    if waiting.len() < MAX_PER_SESSION {
                        waiting.push(captured);
                    }
                    continue;
                }
                Some(_) => vec![captured],
            },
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
    let fingerprint = scrub::fingerprint(&source, &message);
    if !sent.insert(fingerprint.clone()) {
        return;
    }
    let report = Report {
        fingerprint: &fingerprint,
        source: &source,
        message: &message,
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
