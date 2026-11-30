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

Every Monday at 06:00 UTC the Worker posts a summary of the 7 days ending two
days earlier, so late pings have arrived, to the Discord stats channel: daily users, streamers, stickiness, Twitch status,
versions, crashes, feature use and the most changed settings. The queries live
in `cloud/src/stats.ts`; the schedule is `[triggers]` in `wrangler.toml`.

It needs two Worker secrets, set once:

- `vp run cloud:stats-token`: an Account API token with only Account Analytics
  Read.
- `vp run cloud:stats-webhook`: the webhook URL of the stats text channel.

Without them the weekly run logs that it was skipped.
