# Cloud

A Cloudflare Worker the app talks to. It relays feedback and error reports to
the Discord forum, and serves remote settings from KV (`/v1/config`).

- Secrets live in Cloudflare, never in this repo:
  `vp run cloud:webhook`.
- Routes are versioned (`/v1/...`). Installed apps keep calling old routes for
  months, so change a route's shape only by adding a new version.
- Anyone can call the Worker. Check sizes, rate-limit and validate every field;
  never pass text through to Discord without turning mentions off.
- Pure logic (parsing, building messages) lives in its own file with tests;
  `index.ts` only routes and calls out.
- The app's base URL is `CLOUD_URL` in `src-tauri/src/platform/cloud.rs`. The
  updater endpoint in `src-tauri/tauri.conf.json` uses the same address; change
  both.

## Deploy

```powershell
vp run cloud:login
vp run cloud:webhook
vp run cloud:deploy
```

The first deploy prints the Worker's address. Put it in `CLOUD_URL`.

## Remote settings

`cloud/config.json` is pushed to KV with `vp run cloud:config`; no deploy
needed. `off` lists switches the app turns off (`sevenTv`, `betterTtv`,
`frankerFaceZ`, `errorReports`, `usageStats`); `notice` is `{ "id", "en", "fi" }`, shown once
on Home until dismissed. Give each new notice a new `id`.

`update` is `{ "paused", "rollout" }`. The app's updater asks `/v1/update`
first, sending its fixed random bucket (0–99) in `x-deatch-bucket`. The Worker
answers 204 (no update) while paused or when the bucket is not below `rollout`,
otherwise it passes GitHub's `latest.json` through. Installers still come from
GitHub and are checked against the app's signing key. If the Worker fails, the
updater falls back to GitHub directly.

The KV store is created once with `vp run cloud:store`; its id goes in
`wrangler.toml`.

## Usage statistics

Every metric is declared once in `METRICS` in `src/shared/usage.ts`, with its
type and a description; nothing else is collected. To add one, add an entry
there (that line is its privacy review) and record it in the app.

`/v1/usage` takes one anonymous ping per install per day the app was actually
used (a click or key press), sent on the next start. No ID or IP is kept. The
ping is shaped like Mozilla Glean's:

```json
{
  "ping": { "day": "2026-12-01" },
  "client": {
    "app_version": "0.6.0",
    "windows": "Windows 11 Pro",
    "language": "fi",
    "twitch_status": "affiliate",
    "months_since_install": 3
  },
  "metrics": {
    "quantity": { "engagement.active_minutes": 45 },
    "counter": { "chat.messages_sent": 37 },
    "boolean": { "app.crashed": false },
    "labeled_counter": { "promo.clicked": { "feedback": 1 } },
    "labeled_quantity": { "onboarding.first_use_day": { "widget.saved": 12 } },
    "labeled_string": { "settings.changed": { "feed.density": "comfortable" } }
  }
}
```

The Worker keeps only declared metrics of the declared type and writes one row
per value to the `deatch_usage` Analytics Engine dataset: `blob1` metric,
`blob2` label, `blob3` text, `double1` number (booleans are 1 or 0), then
`blob4` day, `blob5` app version, `blob6` Windows, `blob7` language, `blob8`
Twitch status, `blob9` months since install.

Read it with the SQL API and an API token with Account Analytics read access:

```powershell
curl.exe https://api.cloudflare.com/client/v4/accounts/<account id>/analytics_engine/sql `
  -H "Authorization: Bearer <token>" `
  --data "<query>"
```

Useful queries:

- Daily users by Twitch status: `SELECT blob4 AS day, blob8 AS twitch, SUM(_sample_interval) AS users FROM deatch_usage WHERE blob1 = 'engagement.active_minutes' GROUP BY day, twitch ORDER BY day DESC`
- Who streams: `SELECT blob4 AS day, SUM(_sample_interval * double1) AS streamers FROM deatch_usage WHERE blob1 = 'stream.went_live' GROUP BY day`
- Stickiness: `SELECT blob4 AS day, SUM(_sample_interval * double1) / SUM(_sample_interval) AS avg_days_of_7 FROM deatch_usage WHERE blob1 = 'engagement.days_used_7d' GROUP BY day`
- Feature use: `SELECT blob1 AS metric, SUM(_sample_interval) AS users, SUM(_sample_interval * double1) AS times FROM deatch_usage WHERE double1 > 0 AND blob2 = '' GROUP BY metric`
- Changed defaults: `SELECT blob2 AS setting, blob3 AS value, SUM(_sample_interval) AS people FROM deatch_usage WHERE blob1 = 'settings.changed' GROUP BY setting, value ORDER BY people DESC`
