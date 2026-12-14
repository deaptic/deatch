/// <reference types="node" />
import { readFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vite-plus/test";
import worker, { type Env } from "./index.ts";
import { SCHEDULE } from "./stats/index.ts";

const body = JSON.stringify({
  kind: "feature",
  message: "Dark mode for widgets",
  appVersion: "0.5.1",
  os: "Windows 11",
  language: "en-US",
});

const written = vi.fn();
const ai = vi.fn(() =>
  Promise.resolve({ choices: [{ message: { content: "es\nHello" } }] }),
);

const memoryStore = (entries: Record<string, string> = {}) => {
  const data = new Map(Object.entries(entries));
  return {
    data,
    get: (key: string) => Promise.resolve(data.get(key) ?? null),
    put: (key: string, value: string) => {
      data.set(key, value);
      return Promise.resolve();
    },
  };
};

const env = (allowed = true, store = memoryStore(), newPosts = true): Env => ({
  DISCORD_WEBHOOK: "https://discord.test/hook",
  FEEDBACK_LIMIT: { limit: () => Promise.resolve({ success: allowed }) },
  ERROR_LIMIT: { limit: () => Promise.resolve({ success: allowed }) },
  NEW_ERROR_LIMIT: { limit: () => Promise.resolve({ success: newPosts }) },
  USAGE_LIMIT: { limit: () => Promise.resolve({ success: allowed }) },
  UPDATE_LIMIT: { limit: () => Promise.resolve({ success: allowed }) },
  ACCOUNT_ID: "account",
  CONFIG_LIMIT: { limit: () => Promise.resolve({ success: allowed }) },
  TRANSLATE_LIMIT: { limit: () => Promise.resolve({ success: allowed }) },
  AI: { run: ai },
  TWITCH_CLIENT_ID: "deatch",
  USAGE: { writeDataPoint: written },
  STORE: store,
  TAG_ERROR: "777",
});

const JSON_TYPE = { "content-type": "application/json" };

const post = (text: string, path = "/v1/feedback") =>
  new Request(`https://cloud.test${path}`, {
    method: "POST",
    body: text,
    headers: JSON_TYPE,
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

test("valid feedback goes to the Discord webhook", async () => {
  const discord = vi.fn(() => Promise.resolve(new Response(null)));
  vi.stubGlobal("fetch", discord);
  const response = await worker.fetch(post(body), env());
  expect(response.status).toBe(204);
  expect(discord).toHaveBeenCalledWith(
    "https://discord.test/hook",
    expect.objectContaining({ method: "POST" }),
  );
});

test("limited, invalid and unknown requests never reach Discord", async () => {
  const discord = vi.fn();
  vi.stubGlobal("fetch", discord);
  expect((await worker.fetch(post(body), env(false))).status).toBe(429);
  expect((await worker.fetch(post("{"), env())).status).toBe(400);
  expect((await worker.fetch(post(body, "/other"), env())).status).toBe(404);
  expect(discord).not.toHaveBeenCalled();
});

test("an oversized body is refused before it is read as feedback", async () => {
  const discord = vi.fn();
  vi.stubGlobal("fetch", discord);
  const response = await worker.fetch(post("x".repeat(9 * 1024)), env());
  expect(response.status).toBe(413);
  expect(discord).not.toHaveBeenCalled();
});

test("a body declared too large is refused without reading it", async () => {
  const request = new Request("https://cloud.test/v1/feedback", {
    method: "POST",
    headers: { "content-length": String(90 * 1024 * 1024) },
    body: "{}",
  });
  const read = vi.spyOn(request, "text");
  expect((await worker.fetch(request, env())).status).toBe(413);
  expect(read).not.toHaveBeenCalled();
});

const report = JSON.stringify({
  fingerprint: "0123456789abcdef",
  source: "deatch::emotes",
  message: "7tv frame unreadable",
  appVersion: "0.6.0",
  os: "Windows 11",
});

test("a new error opens one post, and repeats go into it once an hour", async () => {
  const discord = vi.fn(() =>
    Promise.resolve(Response.json({ channel_id: "thread1" })),
  );
  vi.stubGlobal("fetch", discord);
  const store = memoryStore();
  const send = () => worker.fetch(post(report, "/v1/errors"), env(true, store));
  await send();
  expect(discord).toHaveBeenLastCalledWith(
    "https://discord.test/hook?wait=true",
    expect.anything(),
  );
  expect(store.data.get("post:0123456789abcdef")).toBe("thread1");
  await send();
  await send();
  expect(discord).toHaveBeenCalledTimes(2);
  expect(discord).toHaveBeenLastCalledWith(
    "https://discord.test/hook?thread_id=thread1",
    expect.anything(),
  );
});

test("odd error reports never reach Discord", async () => {
  const discord = vi.fn();
  vi.stubGlobal("fetch", discord);
  const sent = await worker.fetch(post("{}", "/v1/errors"), env());
  expect(sent.status).toBe(400);
  expect(discord).not.toHaveBeenCalled();
});

test("the config is whatever is stored, or empty", async () => {
  const get = (store = memoryStore()) =>
    worker.fetch(new Request("https://cloud.test/v1/config"), env(true, store));
  expect(await (await get()).json()).toStrictEqual({});
  const stored = memoryStore({ config: '{"off":["sevenTv"]}' });
  expect(await (await get(stored)).json()).toStrictEqual({ off: ["sevenTv"] });
});

test("new error posts are limited per caller and per day", async () => {
  const discord = vi.fn(() =>
    Promise.resolve(Response.json({ channel_id: "thread1" })),
  );
  vi.stubGlobal("fetch", discord);
  const limited = await worker.fetch(
    post(report, "/v1/errors"),
    env(true, memoryStore(), false),
  );
  expect(limited.status).toBe(429);
  const today = `posts:${new Date().toISOString().slice(0, 10)}`;
  const full = memoryStore({ [today]: "100" });
  const capped = await worker.fetch(
    post(report, "/v1/errors"),
    env(true, full),
  );
  expect(capped.status).toBe(429);
  expect(discord).not.toHaveBeenCalled();
});

test("a day summary becomes two rows, and odd ones are refused", async () => {
  written.mockClear();
  const ping = JSON.stringify({
    ping: { day: "2026-12-01" },
    client: {
      app_version: "0.6.0",
      windows: "Windows 11",
      language: "en-US",
      twitch_status: "none",
      months_since_install: 0,
    },
    metrics: {
      counter: { "chat.messages_sent": 2 },
      quantity: { "channels.pinned": 3 },
    },
  });
  expect((await worker.fetch(post(ping, "/v1/usage"), env())).status).toBe(204);
  expect(written).toHaveBeenCalledTimes(2);
  expect((await worker.fetch(post("{}", "/v1/usage"), env())).status).toBe(400);
  expect(written).toHaveBeenCalledTimes(2);
});

test("updates are held back while paused and passed through otherwise", async () => {
  const latest = '{"version":"0.6.0"}';
  const github = vi.fn(() => Promise.resolve(new Response(latest)));
  vi.stubGlobal("fetch", github);
  const ask = () => new Request("https://cloud.test/v1/update");
  const paused = memoryStore({ config: '{"update":{"paused":true}}' });
  expect((await worker.fetch(ask(), env(true, paused))).status).toBe(204);
  expect(github).not.toHaveBeenCalled();
  const response = await worker.fetch(ask(), env());
  expect(response.status).toBe(200);
  expect(await response.text()).toBe(latest);
  expect((await worker.fetch(ask(), env(false))).status).toBe(429);
});

test("every scheduled run posts its report to the stats channel", async () => {
  for (const [cron, stats] of Object.entries(SCHEDULE)) {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        calls.push(url);
        return Promise.resolve(
          url.includes("analytics_engine")
            ? Response.json({ data: [] })
            : new Response(null, { status: 204 }),
        );
      }),
    );
    const waiting: Promise<unknown>[] = [];
    worker.scheduled(
      { cron },
      {
        ...env(),
        ANALYTICS_TOKEN: "token",
        STATS_WEBHOOK: "https://discord.test/stats",
      },
      { waitUntil: (promise) => waiting.push(promise) },
    );
    await Promise.all(waiting);
    const { current } = stats.periods(new Date());
    expect(calls.filter((url) => url.includes("analytics_engine")).length).toBe(
      Object.keys(stats.queries(current)).length * 2,
    );
    expect(calls).toContain("https://discord.test/stats");
  }
});

test("each cron in wrangler.toml has a report", () => {
  const config = readFileSync(
    new URL("../wrangler.toml", import.meta.url),
    "utf8",
  );
  const line = config.match(/^crons = \[(.*)\]$/m)?.[1] ?? "";
  const crons = [...line.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  expect(crons).toStrictEqual(Object.keys(SCHEDULE));
});

test("only the developer's Deatch token can change the remote settings", async () => {
  const twitch = (userId: string, clientId = "deatch") =>
    Response.json({ user_id: userId, client_id: clientId });
  const tokens: Record<string, () => Response> = {
    mine: () => twitch("52679773"),
    other: () => twitch("123"),
    elsewhere: () => twitch("52679773", "another-app"),
  };
  const posted: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) => {
      if (url.includes("oauth2/validate")) {
        const token = String(
          new Headers(init?.headers).get("authorization"),
        ).slice(6);
        return Promise.resolve(
          tokens[token]?.() ?? new Response(null, { status: 401 }),
        );
      }
      posted.push(url);
      return Promise.resolve(new Response(null, { status: 204 }));
    }),
  );
  const store = memoryStore();
  const settings = {
    ...env(true, store),
    STATS_WEBHOOK: "https://discord.test/stats",
  };
  const config = JSON.stringify({
    off: ["sevenTv"],
    notice: null,
    update: { paused: true },
  });
  const put = (token: string | null, body = config) =>
    worker.fetch(
      new Request("https://cloud.test/v1/config", {
        method: "PUT",
        body,
        headers: token
          ? { ...JSON_TYPE, authorization: `Bearer ${token}` }
          : JSON_TYPE,
      }),
      settings,
    );
  expect((await put(null)).status).toBe(401);
  expect((await put("forged")).status).toBe(401);
  expect((await put("other")).status).toBe(403);
  expect((await put("elsewhere")).status).toBe(403);
  expect(store.data.has("config")).toBe(false);
  expect((await put("mine", '{"off":["nope"]}')).status).toBe(400);
  expect((await put("mine")).status).toBe(204);
  expect(JSON.parse(store.data.get("config")!)).toStrictEqual(
    JSON.parse(config),
  );
  expect(posted).toStrictEqual(["https://discord.test/stats"]);
  const read = await worker.fetch(
    new Request("https://cloud.test/v1/config"),
    settings,
  );
  expect(await read.json()).toStrictEqual(JSON.parse(config));
});

test("translations need a Deatch token and stop at the daily limit", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn((_url: string, init?: RequestInit) => {
      const token = new Headers(init?.headers).get("authorization");
      return Promise.resolve(
        token === "OAuth viewer"
          ? Response.json({ user_id: "123", client_id: "deatch" })
          : new Response(null, { status: 401 }),
      );
    }),
  );
  ai.mockClear();
  const store = memoryStore();
  const ask = (token: string | null) =>
    worker.fetch(
      new Request("https://cloud.test/v1/translate", {
        method: "POST",
        body: JSON.stringify({ text: "hola", target: "en" }),
        headers: token
          ? { ...JSON_TYPE, authorization: `Bearer ${token}` }
          : JSON_TYPE,
      }),
      env(true, store),
    );
  expect((await ask(null)).status).toBe(401);
  expect((await ask("forged")).status).toBe(401);
  expect(ai).not.toHaveBeenCalled();
  const answered = await ask("viewer");
  expect(await answered.json()).toStrictEqual({ from: "es", text: "Hello" });
  const today = `translations:123:${new Date().toISOString().slice(0, 10)}`;
  expect(store.data.get(today)).toBe("1");
  store.data.set(today, "50");
  expect((await ask("viewer")).status).toBe(429);
  expect(ai).toHaveBeenCalledTimes(1);
});
