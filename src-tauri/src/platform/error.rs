use twitch_api::client::CompatError;
use twitch_api::helix::{
    ClientRequestError, HelixRequestDeleteError, HelixRequestGetError, HelixRequestPatchError,
    HelixRequestPostError, HelixRequestPutError,
};
use twitch_api::twitch_oauth2::tokens::errors::{
    DeviceUserTokenExchangeError, RefreshTokenError, RetrieveTokenError,
};

#[derive(Debug, Clone, thiserror::Error, serde::Serialize, specta::Type)]
#[serde(tag = "kind", content = "message", rename_all = "camelCase")]
pub enum Error {
    #[error("not authenticated")]
    NotAuthenticated,
    #[error("{message} ({status})")]
    Helix { status: u16, message: String },
    #[error("{0}")]
    Http(String),
    #[error("{0}")]
    Auth(String),
    #[error("token missing scope {scope}")]
    MissingScope { scope: String },
    #[error("{0}")]
    Discord(String),
    #[error("{0}")]
    Io(String),
    #[error("{0}")]
    Invalid(String),
    #[error("rate limited")]
    RateLimited,
    #[error("{0}")]
    Unavailable(String),
    #[error("{0}")]
    Unreachable(String),
}

pub type Result<T> = std::result::Result<T, Error>;

impl From<ClientRequestError<reqwest::Error>> for Error {
    fn from(e: ClientRequestError<reqwest::Error>) -> Self {
        match e {
            ClientRequestError::HelixRequestGetError(HelixRequestGetError::Error {
                status,
                message,
                ..
            })
            | ClientRequestError::HelixRequestDeleteError(HelixRequestDeleteError::Error {
                status,
                message,
                ..
            })
            | ClientRequestError::HelixRequestPostError(HelixRequestPostError::Error {
                status,
                message,
                ..
            })
            | ClientRequestError::HelixRequestPutError(HelixRequestPutError::Error {
                status,
                message,
                ..
            })
            | ClientRequestError::HelixRequestPatchError(HelixRequestPatchError::Error {
                status,
                message,
                ..
            }) => Self::Helix {
                status: status.as_u16(),
                message,
            },
            ClientRequestError::RequestError(e) => e.into(),
            unreadable @ (ClientRequestError::HelixRequestGetError(_)
            | ClientRequestError::HelixRequestDeleteError(_)
            | ClientRequestError::HelixRequestPostError(_)
            | ClientRequestError::HelixRequestPutError(_)
            | ClientRequestError::HelixRequestPatchError(_)) => {
                Self::Invalid(unreadable.to_string())
            }
            other => Self::Http(other.to_string()),
        }
    }
}

impl From<reqwest::Error> for Error {
    fn from(e: reqwest::Error) -> Self {
        let message = e.to_string();
        if e.is_builder() || e.is_redirect() || e.status().is_some_and(|s| s.is_client_error()) {
            Self::Http(message)
        } else {
            Self::Unreachable(message)
        }
    }
}

macro_rules! from_display {
    ($variant:ident: $($source:ty),+ $(,)?) => {
        $(
            impl From<$source> for Error {
                fn from(e: $source) -> Self {
                    Self::$variant(e.to_string())
                }
            }
        )+
    };
}

type OAuthError = CompatError<reqwest::Error>;

from_display!(
    Auth: RefreshTokenError<OAuthError>,
    RetrieveTokenError<OAuthError>,
    DeviceUserTokenExchangeError<OAuthError>,
    keyring_core::Error,
);
from_display!(Discord: discord_rich_presence::error::Error);
from_display!(Io: std::io::Error, tauri::Error, rusqlite::Error);
from_display!(
    Invalid: serde_json::Error,
    twitch_api::types::TimestampParseError,
    url::ParseError,
    time::error::Parse,
    time::error::Format,
);

impl<T> From<tokio::sync::mpsc::error::SendError<T>> for Error {
    fn from(e: tokio::sync::mpsc::error::SendError<T>) -> Self {
        Self::Io(e.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::Error;
    use serde_json::json;
    use twitch_api::helix::{ClientRequestError, HelixRequestGetError, HelixRequestPostError};

    #[test]
    fn serializes_as_kind_and_message() {
        assert_eq!(
            serde_json::to_value(Error::NotAuthenticated).unwrap(),
            json!({ "kind": "notAuthenticated" })
        );
        assert_eq!(
            serde_json::to_value(Error::Helix {
                status: 429,
                message: "nope".into()
            })
            .unwrap(),
            json!({ "kind": "helix", "message": { "status": 429, "message": "nope" } })
        );
    }

    #[test]
    fn maps_helix_response_errors_to_their_message() {
        let upstream: ClientRequestError<reqwest::Error> =
            ClientRequestError::HelixRequestPostError(HelixRequestPostError::Error {
                error: "Forbidden".into(),
                status: http::StatusCode::FORBIDDEN,
                message: "user is not a moderator".into(),
                uri: http::Uri::from_static("https://api.twitch.tv/helix/moderation/bans"),
                body: Default::default(),
            });
        assert!(matches!(
            Error::from(upstream),
            Error::Helix { status: 403, message } if message == "user is not a moderator"
        ));
    }

    #[test]
    fn maps_other_client_errors_to_http() {
        let upstream: ClientRequestError<reqwest::Error> =
            ClientRequestError::Custom("socket closed".into());
        assert!(matches!(Error::from(upstream), Error::Http(m) if m.contains("socket closed")));
    }

    #[test]
    fn maps_an_unreadable_twitch_reply_to_invalid() {
        let upstream: ClientRequestError<reqwest::Error> =
            ClientRequestError::HelixRequestGetError(HelixRequestGetError::InvalidResponse {
                reason: "missing data",
                response: "{}".into(),
                status: http::StatusCode::OK,
                uri: http::Uri::from_static("https://api.twitch.tv/helix/streams"),
            });
        assert!(matches!(Error::from(upstream), Error::Invalid(_)));
    }

    #[test]
    fn maps_a_failed_twitch_connection_to_unreachable() {
        let refused = tauri::async_runtime::block_on(async {
            crate::platform::http::client()
                .unwrap()
                .get("http://127.0.0.1:1/helix/streams")
                .send()
                .await
        })
        .unwrap_err();
        let upstream: ClientRequestError<reqwest::Error> =
            ClientRequestError::RequestError(refused);
        assert!(matches!(Error::from(upstream), Error::Unreachable(_)));
    }

    #[test]
    fn maps_a_reply_cut_off_midway_to_unreachable() {
        use std::io::{Read, Write};
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        std::thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let _ = stream.read(&mut [0; 1024]);
            let _ = stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 100\r\n\r\n{");
        });
        let cut = tauri::async_runtime::block_on(async {
            crate::platform::http::client()
                .unwrap()
                .get(format!("http://{address}/"))
                .send()
                .await?
                .bytes()
                .await
        })
        .unwrap_err();
        assert!(cut.is_decode());
        assert!(matches!(Error::from(cut), Error::Unreachable(_)));
    }
}
