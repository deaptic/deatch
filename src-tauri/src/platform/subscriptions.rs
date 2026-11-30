use std::collections::HashSet;
use std::fmt::Display;
use std::hash::Hash;
use std::time::Duration;

use futures_util::stream::SplitSink;
use futures_util::{SinkExt, StreamExt};
use tokio::sync::mpsc::{unbounded_channel, UnboundedReceiver, UnboundedSender};
use tokio::time::{interval_at, Instant};
use tokio_tungstenite::tungstenite::{Error as WsError, Message};

use crate::platform::error::Result;
use crate::platform::ws::{self, Socket};

const RECONNECT_DELAY: Duration = Duration::from_secs(5);
const READ_TIMEOUT: Duration = Duration::from_secs(90);
const PING_EVERY: Duration = Duration::from_secs(30);

type Writer = SplitSink<Socket, Message>;

pub trait Feed: Send + 'static {
    type Topic: Clone + Eq + Hash + Display + Send + Sync + 'static;
    const NAME: &'static str;
    const URL: &'static str;
    fn join(topic: &Self::Topic) -> Vec<String>;
    fn leave(topic: &Self::Topic) -> Vec<String>;
    fn receive(app: &tauri::AppHandle, text: &str);
    fn reconnected(app: &tauri::AppHandle);
}

pub enum Op<T> {
    Join(T),
    Leave(T),
    Send(String),
}

pub struct Subscriptions<T>(UnboundedSender<Op<T>>);

impl<T> Subscriptions<T> {
    pub fn request(&self, op: Op<T>) -> Result<()> {
        Ok(self.0.send(op)?)
    }
}

pub fn spawn<F: Feed>(app: tauri::AppHandle) -> Subscriptions<F::Topic> {
    let (tx, rx) = unbounded_channel();
    tauri::async_runtime::spawn(run::<F>(app, rx));
    Subscriptions(tx)
}

enum End {
    Lost,
    Stopped,
}

async fn run<F: Feed>(app: tauri::AppHandle, mut rx: UnboundedReceiver<Op<F::Topic>>) {
    let mut active = HashSet::new();
    loop {
        match ws::connect(F::URL).await {
            Ok(socket) => {
                if let End::Stopped = serve::<F>(&app, socket, &mut rx, &mut active).await {
                    return;
                }
            }
            Err(e) => log::warn!("{} connect failed: {e}", F::NAME),
        }
        tokio::time::sleep(RECONNECT_DELAY).await;
    }
}

async fn serve<F: Feed>(
    app: &tauri::AppHandle,
    socket: Socket,
    rx: &mut UnboundedReceiver<Op<F::Topic>>,
    active: &mut HashSet<F::Topic>,
) -> End {
    log::info!("{} connected, rejoining {} topics", F::NAME, active.len());
    let (mut write, mut read) = socket.split();
    for topic in active.iter() {
        if send_all::<F>(&mut write, F::join(topic)).await.is_err() {
            return End::Lost;
        }
    }
    if !active.is_empty() {
        F::reconnected(app);
    }
    let silence = tokio::time::sleep(READ_TIMEOUT);
    tokio::pin!(silence);
    let mut ping = interval_at(Instant::now() + PING_EVERY, PING_EVERY);
    loop {
        tokio::select! {
            op = rx.recv() => match op {
                Some(op) => {
                    if apply::<F>(&mut write, active, op).await.is_err() {
                        return End::Lost;
                    }
                }
                None => return End::Stopped,
            },
            message = read.next() => {
                silence.as_mut().reset(Instant::now() + READ_TIMEOUT);
                match message {
                    Some(Ok(Message::Text(text))) => F::receive(app, &text),
                    Some(Ok(Message::Close(frame))) => {
                        log::info!("{} closed by server: {frame:?}", F::NAME);
                        return End::Lost;
                    }
                    Some(Ok(_)) => {}
                    Some(Err(e)) => {
                        log::warn!("{} socket error: {e}", F::NAME);
                        return End::Lost;
                    }
                    None => {
                        log::info!("{} socket ended", F::NAME);
                        return End::Lost;
                    }
                }
            }
            _ = ping.tick() => {
                if send::<F>(&mut write, Message::Ping(Default::default())).await.is_err() {
                    return End::Lost;
                }
            }
            () = &mut silence => {
                log::warn!("{} silent for {READ_TIMEOUT:?}, reconnecting", F::NAME);
                return End::Lost;
            }
        }
    }
}

async fn apply<F: Feed>(
    write: &mut Writer,
    active: &mut HashSet<F::Topic>,
    op: Op<F::Topic>,
) -> std::result::Result<(), WsError> {
    match op {
        Op::Join(topic) => {
            if active.insert(topic.clone()) {
                log::info!("{} join {topic}", F::NAME);
                send_all::<F>(write, F::join(&topic)).await?;
            }
        }
        Op::Leave(topic) => {
            if active.remove(&topic) {
                log::info!("{} leave {topic}", F::NAME);
                send_all::<F>(write, F::leave(&topic)).await?;
            }
        }
        Op::Send(text) => send::<F>(write, Message::Text(text.into())).await?,
    }
    Ok(())
}

async fn send<F: Feed>(write: &mut Writer, message: Message) -> std::result::Result<(), WsError> {
    write
        .send(message)
        .await
        .inspect_err(|e| log::warn!("{} send failed: {e}", F::NAME))
}

async fn send_all<F: Feed>(
    write: &mut Writer,
    texts: Vec<String>,
) -> std::result::Result<(), WsError> {
    for text in texts {
        send::<F>(write, Message::Text(text.into())).await?;
    }
    Ok(())
}
