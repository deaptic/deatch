pub mod ads;
pub mod auth;
pub mod bits;
pub mod blocks;
pub mod channels;
pub mod charity;
pub mod chat;
pub mod chatters;
pub mod client;
pub mod clips;
pub mod eventsub;
pub mod follow_history;
pub mod goals;
pub mod hype_train;
pub mod moderation;
pub mod polls;
pub mod predictions;
pub mod raids;
pub mod schedule;
pub mod search;
pub mod streams;
pub mod subscriptions;
pub mod users;
pub mod videos;
pub mod whispers;

use crate::platform::error::{Error, Result};
use crate::platform::lock::lock;
use auth::session::Session;
use client::ids::UserId;
use std::sync::{Arc, Mutex};
use tauri::async_runtime::JoinHandle;
use twitch_api::twitch_oauth2::UserToken;
use twitch_api::HelixClient;

pub type Helix = HelixClient<'static, client::transport::HelixTransport>;

#[derive(Clone)]
pub struct Twitch {
    helix: Helix,
    session: Arc<Session>,
    eventsub: Arc<eventsub::Handle>,
    login: Arc<Mutex<Login>>,
}

#[derive(Default)]
struct Login {
    generation: u64,
    task: Option<JoinHandle<()>>,
}

pub struct Authed<'a> {
    pub helix: &'a Helix,
    pub token: UserToken,
}

impl Twitch {
    pub fn new(http: reqwest::Client, app: tauri::AppHandle) -> Self {
        Self {
            helix: HelixClient::with_client(client::transport::HelixTransport::new(http)),
            session: Arc::new(Session::new(app)),
            eventsub: Arc::default(),
            login: Arc::default(),
        }
    }

    pub fn begin_login(&self) -> u64 {
        let mut login = lock(&self.login);
        login.generation += 1;
        if let Some(task) = login.task.take() {
            task.abort();
        }
        login.generation
    }

    pub fn attach_login(&self, generation: u64, task: JoinHandle<()>) {
        let mut login = lock(&self.login);
        if login.generation == generation {
            login.task = Some(task);
        } else {
            task.abort();
        }
    }

    pub async fn viewer(&self) -> Result<UserId> {
        self.session.user_id().await.ok_or(Error::NotAuthenticated)
    }

    pub async fn authed(&self) -> Result<Authed<'_>> {
        let token = self.session.valid(&self.helix).await?;
        Ok(self.with_token(token))
    }

    fn with_token(&self, token: UserToken) -> Authed<'_> {
        Authed {
            helix: &self.helix,
            token,
        }
    }

    fn rate_limited_for(&self) -> Option<std::time::Duration> {
        self.helix.get_client().paused_for()
    }

    pub fn eventsub_stats(&self) -> eventsub::dto::EventSubStats {
        self.eventsub.stats()
    }
}
