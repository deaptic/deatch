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
- The app's single base URL is `CLOUD_URL` in `src-tauri/src/platform/cloud.rs`.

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
`frankerFaceZ`, `errorReports`); `notice` is `{ "id", "en", "fi" }`, shown once
on Home until dismissed. Give each new notice a new `id`.

The KV store is created once with `vp run cloud:store`; its id goes in
`wrangler.toml`.
