# Cloud

A Cloudflare Worker the app talks to. It relays feedback and error reports to
the Discord forum, and serves remote settings from KV (`/v1/config`).

- Secrets live in Cloudflare, never in this repo:
  `vp run cloud:webhook`.
- Routes are versioned (`/v1/...`). Installed apps keep calling old routes for
  months, so change a route's shape only by adding a new version.
- Anyone can call the Worker. Check sizes, rate-limit and validate every field;
  never pass text through to Discord without turning mentions off.
- Routes are a Hono app in `index.ts`. Each route lists its steps in order:
  `limited` (429), `sized` (413), `signedIn` / `developer` (401, 403), then
  `valid(schema)` (400), so the cheap refusals come first.
- Every body is a Zod schema next to the logic that uses it (`FeedbackSchema`
  in `feedback.ts`, ...); shared pieces are in `schema.ts`. Bodies must be sent
  as `application/json`.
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

The config lives in KV and is edited in the app: Settings > Developer >
Remote settings, shown only to the developer's Twitch account. `GET
/v1/config` is public; `PUT /v1/config` replaces it and needs `Authorization:
Bearer <Twitch token>`. The Worker asks Twitch's `oauth2/validate` who the
token belongs to and accepts only `DEVELOPER_ID` (`src/shared/remote.ts`) with
a token made for Deatch (`TWITCH_CLIENT_ID`); others get 401 or 403. A valid
answer is remembered for a minute by the token's hash. The new config is
checked before it is saved, and each change posts a line to the stats channel.

`off` lists switches the app turns off (`sevenTv`, `betterTtv`,
`frankerFaceZ`, `errorReports`, `usageStats`); `notice` is `{ "id", "en" }`, English only,
shown in the strip under the title bar until dismissed. The app gives changed notice text a new
`id`.

If the app itself is broken, write the config directly:

```powershell
vp dlx wrangler@4 kv key put config '{"off":[],"notice":null,"update":{"paused":true}}' --binding STORE --remote --config cloud/wrangler.toml
```

`update` is `{ "paused" }`. The app's updater asks `/v1/update` first. The
Worker answers 204 (no update) while paused, otherwise it passes GitHub's `latest.json` through. Installers still come from
GitHub and are checked against the app's signing key. If the Worker fails, the
updater falls back to GitHub directly.

The KV store is created once with `vp run cloud:store`; its id goes in
`wrangler.toml`.

## Translation

`POST /v1/translate` takes `{ text, target }` with `Authorization: Bearer
<Twitch token>` and answers `{ from, text }`. Only tokens made for Deatch are
accepted, checked the same way as remote settings. Each Twitch account gets
`DAILY_TRANSLATIONS` a day, counted in KV under `translations:<user>:<day>`,
plus `TRANSLATE_LIMIT` per minute per IP. Workers AI (`MODEL` in
`src/translate.ts`) detects the language and translates; nothing is stored.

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
Twitch status, `blob9` months since install. The index is `metric:label`
(just the metric when unlabeled): Analytics Engine samples per index, so one
ping must not write many rows to the same index.

The Worker posts three reports to the Discord stats channel, each compared with
the period before. Each waits two days so late pings have arrived:

- Daily, 06:00 UTC, health and pulse: the day before yesterday against the same
  weekday a week earlier. Users, minutes, streamers, busiest hours, which
  commands couldn't reach their service, and users, crashes and errors by
  version.
- Weekly, Tuesday 06:05 UTC, how the app is used: Monday to Sunday. People,
  users per weekday, minutes, streamers, stickiness, busiest hours, crashes,
  feature use, promos and the most changed settings.
- Monthly, the 3rd at 06:10 UTC, growth and audience: the last calendar month.
  People, new installs, users a day, stickiness, Twitch status, languages,
  Windows, install age and how soon new installs first use each feature.

People is estimated without an ID by adding up `1 / days_used_7d` (monthly:
`days_used_28d`) over the period's pings. Each report is a file in
`cloud/src/stats/`; `SCHEDULE` in its `index.ts` maps each cron in
`[triggers]` in `wrangler.toml` to its report.

It needs two Worker secrets, set once:

- `vp run cloud:stats-token`: an Account API token with only Account Analytics
  Read.
- `vp run cloud:stats-webhook`: the webhook URL of the stats text channel.

Without them the weekly run logs that it was skipped.
