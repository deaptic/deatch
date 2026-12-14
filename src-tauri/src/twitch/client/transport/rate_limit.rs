use crate::platform::lock::lock;
use http::HeaderMap;
use std::sync::Mutex;
use std::time::Duration;

use super::HELIX_HOST;

const MAX_PAUSE: Duration = Duration::from_secs(60);

const BULK_LEAVES: u32 = 400;

#[derive(Clone, Copy)]
struct Budget {
    remaining: u32,
    resets_at: u64,
}

#[derive(Default)]
pub struct RateLimit {
    budget: Mutex<Option<Budget>>,
}

impl RateLimit {
    pub async fn wait(&self) {
        if let Some(wait) = self.paused_for() {
            tokio::time::sleep(wait).await;
        }
    }

    pub async fn wait_for_spare(&self) {
        if let Some(wait) = self.short_of(BULK_LEAVES) {
            tokio::time::sleep(wait).await;
        }
    }

    pub fn paused_for(&self) -> Option<Duration> {
        self.short_of(1)
    }

    fn short_of(&self, needed: u32) -> Option<Duration> {
        let budget = (*lock(&self.budget))?;
        (budget.remaining < needed)
            .then(|| until(budget.resets_at, now()))
            .flatten()
    }

    pub fn observe(&self, host: Option<&str>, headers: &HeaderMap) {
        if host != Some(HELIX_HOST) {
            return;
        }
        let remaining = header_number::<u32>(headers, "ratelimit-remaining");
        let resets_at = header_number::<u64>(headers, "ratelimit-reset");
        if let (Some(remaining), Some(resets_at)) = (remaining, resets_at) {
            *lock(&self.budget) = Some(Budget {
                remaining,
                resets_at,
            });
        }
    }
}

fn header_number<T: std::str::FromStr>(headers: &HeaderMap, name: &str) -> Option<T> {
    headers.get(name)?.to_str().ok()?.parse().ok()
}

fn now() -> u64 {
    crate::platform::clock::since_epoch().as_secs()
}

fn until(at: u64, now: u64) -> Option<Duration> {
    (at > now).then(|| Duration::from_secs(at - now).min(MAX_PAUSE))
}

#[cfg(test)]
mod tests {
    use super::*;

    const HELIX: Option<&str> = Some(HELIX_HOST);

    fn headers(remaining: &str, reset: &str) -> HeaderMap {
        let mut h = HeaderMap::new();
        h.insert("Ratelimit-Remaining", remaining.parse().unwrap());
        h.insert("Ratelimit-Reset", reset.parse().unwrap());
        h
    }

    fn future() -> String {
        (now() + 30).to_string()
    }

    #[test]
    fn pauses_only_while_exhausted() {
        let limit = RateLimit::default();
        limit.observe(HELIX, &headers("0", &future()));
        assert!(limit.paused_for().is_some());
        limit.observe(HELIX, &headers("799", &future()));
        assert!(limit.paused_for().is_none());
    }

    #[test]
    fn bulk_work_waits_while_half_the_budget_is_used() {
        let limit = RateLimit::default();
        assert!(limit.short_of(BULK_LEAVES).is_none());
        limit.observe(HELIX, &headers("399", &future()));
        assert!(limit.short_of(BULK_LEAVES).is_some());
        assert!(limit.paused_for().is_none());
        limit.observe(HELIX, &headers("400", &future()));
        assert!(limit.short_of(BULK_LEAVES).is_none());
    }

    #[test]
    fn ignores_other_twitch_hosts() {
        let limit = RateLimit::default();
        limit.observe(Some("id.twitch.tv"), &headers("0", &future()));
        assert!(limit.paused_for().is_none());
    }

    #[test]
    fn ignores_missing_or_malformed_headers() {
        let limit = RateLimit::default();
        limit.observe(HELIX, &headers("0", &future()));
        limit.observe(HELIX, &HeaderMap::new());
        limit.observe(HELIX, &headers("lots", &future()));
        assert!(limit.paused_for().is_some());
    }

    #[test]
    fn measures_time_until_reset() {
        assert_eq!(until(110, 100), Some(Duration::from_secs(10)));
        assert_eq!(until(100_000, 100), Some(MAX_PAUSE));
        assert_eq!(until(100, 100), None);
        assert_eq!(until(90, 100), None);
    }
}
