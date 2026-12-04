use crate::platform::error::{Error, Result};
use crate::platform::public_net::{self, PublicOnly};
use reqwest::{IntoUrl, Method, StatusCode, Url};
use serde::de::DeserializeOwned;
use std::fmt::Display;
use std::sync::Arc;
use std::time::{Duration, Instant};

const TIMEOUT: Duration = Duration::from_secs(15);
const CONNECT_TIMEOUT: Duration = Duration::from_secs(5);

pub fn client() -> reqwest::Result<reqwest::Client> {
    reqwest::Client::builder()
        .timeout(TIMEOUT)
        .connect_timeout(CONNECT_TIMEOUT)
        .user_agent(concat!("Deatch/", env!("CARGO_PKG_VERSION")))
        .dns_resolver(Arc::new(PublicOnly))
        .redirect(public_net::redirects())
        .build()
}

pub fn url(base: &str, segments: &[&str]) -> Result<Url> {
    let mut url = Url::parse(base)?;
    url.path_segments_mut()
        .map_err(|()| Error::Invalid(format!("{base} cannot take path segments")))?
        .pop_if_empty()
        .extend(segments);
    Ok(url)
}

pub async fn get_json<T: DeserializeOwned>(http: &reqwest::Client, url: impl IntoUrl) -> Result<T> {
    let request = http.get(url).build()?;
    let target = request.url().clone();
    let started = Instant::now();
    let result = async {
        let response = http.execute(request).await?;
        let status = response.status();
        Ok((status, response.bytes().await?))
    }
    .await
    .map_err(reqwest::Error::without_url);
    log_request(
        &Method::GET,
        target.host_str().unwrap_or_default(),
        target.path(),
        started,
        result
            .as_ref()
            .map(|(status, body)| (*status, body.as_ref())),
    );
    let (status, body) = result?;
    check_status(status, target.path())?;
    Ok(serde_json::from_slice(&body)?)
}

fn check_status(status: StatusCode, path: &str) -> Result<()> {
    if status.is_success() || status == StatusCode::NOT_FOUND {
        Ok(())
    } else if status.is_server_error() {
        Err(Error::Unreachable(format!("{path} returned {status}")))
    } else {
        Err(Error::Http(format!("{path} returned {status}")))
    }
}

pub fn log_request<E: Display>(
    method: &Method,
    host: &str,
    path: &str,
    started: Instant,
    outcome: std::result::Result<(StatusCode, &[u8]), &E>,
) {
    let ms = started.elapsed().as_millis();
    match outcome {
        Ok((status, _)) if status.is_success() && method == Method::GET => {
            log::debug!("{method} {host}{path} status={} ms={ms}", status.as_u16())
        }
        Ok((status, _)) if status.is_success() => {
            log::info!("{method} {host}{path} status={} ms={ms}", status.as_u16())
        }
        Ok((status, body)) => log::debug!(
            "{method} {host}{path} status={} ms={ms} body={}",
            status.as_u16(),
            String::from_utf8_lossy(body)
        ),
        Err(e) => log::debug!("{method} {host}{path} failed ms={ms}: {e}"),
    }
}

#[cfg(test)]
mod tests {
    use super::{check_status, client, get_json, url};
    use crate::platform::error::Error;
    use reqwest::StatusCode;

    #[test]
    fn url_encodes_each_segment() {
        assert_eq!(
            url("https://a.test/v1/room/", &["a/b c", "%"])
                .unwrap()
                .as_str(),
            "https://a.test/v1/room/a%2Fb%20c/%25"
        );
    }

    #[test]
    fn only_not_found_passes_among_failures() {
        assert!(check_status(StatusCode::OK, "/x").is_ok());
        assert!(check_status(StatusCode::NOT_FOUND, "/x").is_ok());
        assert!(matches!(
            check_status(StatusCode::TOO_MANY_REQUESTS, "/x"),
            Err(Error::Http(_))
        ));
        assert!(matches!(
            check_status(StatusCode::BAD_GATEWAY, "/x"),
            Err(Error::Unreachable(_))
        ));
    }

    #[test]
    fn failed_requests_never_expose_the_query() {
        let result = tauri::async_runtime::block_on(get_json::<serde_json::Value>(
            &client().unwrap(),
            "http://127.0.0.1:1/oauth2/revoke?token=secret",
        ));
        let error = result.unwrap_err();
        assert!(matches!(error, Error::Unreachable(_)), "{error:?}");
        assert!(!error.to_string().contains("secret"), "{error}");
    }
}
