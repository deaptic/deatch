import { discordMessage, parseFeedback } from "./feedback.ts";
import {
  type ErrorReport,
  newPost,
  parseReport,
  repeatLine,
} from "./errors.ts";
import { type DataPoint, dataPoints, parseUsage } from "./usage.ts";
import { updatesPaused } from "./update.ts";
import {
  type Results,
  type Row,
  SCHEDULE,
  statsMessage,
} from "./stats/index.ts";
import { DEVELOPER_ID } from "../../src/shared/remote.ts";
import { describeConfig, parseConfig } from "./config.ts";
import {
  DAILY_TRANSLATIONS,
  MODEL,
  modelInput,
  parseAnswer,
  parseRequest,
} from "./translate.ts";

type RateLimit = {
  limit(options: { key: string }): Promise<{ success: boolean }>;
};

type Store = {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number },
  ): Promise<void>;
};

export type Env = {
  DISCORD_WEBHOOK: string;
  FEEDBACK_LIMIT: RateLimit;
  ERROR_LIMIT: RateLimit;
  NEW_ERROR_LIMIT: RateLimit;
  STORE: Store;
  USAGE: { writeDataPoint(point: DataPoint): void };
  USAGE_LIMIT: RateLimit;
  UPDATE_LIMIT: RateLimit;
  CONFIG_LIMIT: RateLimit;
  TRANSLATE_LIMIT: RateLimit;
  AI: { run(model: string, input: object): Promise<unknown> };
  ACCOUNT_ID: string;
  TWITCH_CLIENT_ID: string;
  ANALYTICS_TOKEN?: string;
  STATS_WEBHOOK?: string;
  TAG_BUG?: string;
  TAG_FEATURE?: string;
  TAG_OTHER?: string;
  TAG_ERROR?: string;
};

const MAX_BODY = 8 * 1024;
const POST_TTL_S = 30 * 24 * 60 * 60;
const REPEAT_TTL_S = 60 * 60;
const CONFIG_KEY = "config";
const DAILY_NEW_POSTS = 100;
const DAY_TTL_S = 2 * 24 * 60 * 60;
const LATEST_RELEASE =
  "https://github.com/deaptic/deatch/releases/latest/download/latest.json";
const RELEASE_CACHE_S = 300;
const CONFIG_CACHE_MS = 60_000;
const TWITCH_VALIDATE = "https://id.twitch.tv/oauth2/validate";
const IDENTITY_CACHE_MS = 60_000;

const status = (code: number) => new Response(null, { status: code });

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function allowed(limit: RateLimit, request: Request): Promise<boolean> {
  const caller = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const { success } = await limit.limit({ key: caller });
  return success;
}

async function readJson(request: Request, limit: RateLimit): Promise<unknown> {
  if (!(await allowed(limit, request))) return status(429);
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY) return status(413);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return status(413);
  return parseJson(raw);
}

function postToDiscord(url: string, message: object): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(message),
  });
}

function outcome(posted: Response): Response {
  if (!posted.ok) console.error(`discord webhook failed: ${posted.status}`);
  return status(posted.ok ? 204 : 502);
}

async function sendFeedback(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request, env.FEEDBACK_LIMIT);
  if (body instanceof Response) return body;
  const feedback = parseFeedback(body);
  if (!feedback) return status(400);
  const message = discordMessage(feedback, {
    bug: env.TAG_BUG,
    feature: env.TAG_FEATURE,
    other: env.TAG_OTHER,
  });
  return outcome(await postToDiscord(env.DISCORD_WEBHOOK, message));
}

async function openPost(
  report: ErrorReport,
  request: Request,
  env: Env,
): Promise<Response> {
  if (!(await allowed(env.NEW_ERROR_LIMIT, request))) return status(429);
  const dayKey = `posts:${new Date().toISOString().slice(0, 10)}`;
  const today = Number(await env.STORE.get(dayKey)) || 0;
  if (today >= DAILY_NEW_POSTS) return status(429);
  const url = `${env.DISCORD_WEBHOOK}?wait=true`;
  const posted = await postToDiscord(url, newPost(report, env.TAG_ERROR));
  if (posted.ok) {
    await env.STORE.put(dayKey, String(today + 1), {
      expirationTtl: DAY_TTL_S,
    });
    const { channel_id } = (await posted.json()) as { channel_id?: string };
    if (channel_id) {
      await env.STORE.put(`post:${report.fingerprint}`, channel_id, {
        expirationTtl: POST_TTL_S,
      });
    }
  }
  return outcome(posted);
}

async function addRepeat(
  report: ErrorReport,
  thread: string,
  env: Env,
): Promise<Response> {
  const seenKey = `seen:${report.fingerprint}:${report.appVersion}`;
  if (await env.STORE.get(seenKey)) return status(204);
  await env.STORE.put(seenKey, "1", { expirationTtl: REPEAT_TTL_S });
  const url = `${env.DISCORD_WEBHOOK}?thread_id=${encodeURIComponent(thread)}`;
  return outcome(await postToDiscord(url, repeatLine(report)));
}

async function sendError(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request, env.ERROR_LIMIT);
  if (body instanceof Response) return body;
  const report = parseReport(body);
  if (!report) return status(400);
  const thread = await env.STORE.get(`post:${report.fingerprint}`);
  return thread
    ? addRepeat(report, thread, env)
    : openPost(report, request, env);
}

async function sendUsage(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request, env.USAGE_LIMIT);
  if (body instanceof Response) return body;
  const usage = parseUsage(body);
  if (!usage) return status(400);
  for (const point of dataPoints(usage)) env.USAGE.writeDataPoint(point);
  return status(204);
}

const configCache = new WeakMap<Store, { at: number; text: string }>();

async function storedConfig(store: Store): Promise<string> {
  const cached = configCache.get(store);
  if (cached && Date.now() - cached.at < CONFIG_CACHE_MS) return cached.text;
  const text = (await store.get(CONFIG_KEY)) ?? "{}";
  configCache.set(store, { at: Date.now(), text });
  return text;
}

async function latestRelease(request: Request, env: Env): Promise<Response> {
  if (!(await allowed(env.UPDATE_LIMIT, request))) return status(429);
  if (updatesPaused(parseJson(await storedConfig(env.STORE)))) {
    return status(204);
  }
  const latest = await fetch(LATEST_RELEASE, {
    cf: { cacheTtl: RELEASE_CACHE_S, cacheEverything: true },
  } as RequestInit);
  if (!latest.ok) return status(502);
  return new Response(latest.body, {
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  });
}

async function config(env: Env): Promise<Response> {
  return new Response(await storedConfig(env.STORE), {
    headers: {
      "content-type": "application/json",
      "cache-control": "max-age=300",
    },
  });
}

type Identity = { userId: string; clientId: string; at: number };

const identities = new Map<string, Identity>();

async function fingerprintOf(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function identify(token: string): Promise<Identity | null> {
  const key = await fingerprintOf(token);
  const now = Date.now();
  for (const [old, identity] of identities) {
    if (now - identity.at >= IDENTITY_CACHE_MS) identities.delete(old);
  }
  const known = identities.get(key);
  if (known) return known;
  const checked = await fetch(TWITCH_VALIDATE, {
    headers: { Authorization: `OAuth ${token}` },
  });
  if (!checked.ok) return null;
  const { user_id, client_id } = (await checked.json()) as {
    user_id?: string;
    client_id?: string;
  };
  if (!user_id || !client_id) return null;
  const identity = { userId: user_id, clientId: client_id, at: now };
  identities.set(key, identity);
  return identity;
}

async function deatchUser(
  request: Request,
  env: Env,
): Promise<string | number> {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return 401;
  const identity = await identify(token);
  if (!identity) return 401;
  return identity.clientId === env.TWITCH_CLIENT_ID ? identity.userId : 403;
}

async function maintainer(request: Request, env: Env): Promise<number | null> {
  const userId = await deatchUser(request, env);
  if (typeof userId === "number") return userId;
  return userId === DEVELOPER_ID ? null : 403;
}

async function translate(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request, env.TRANSLATE_LIMIT);
  if (body instanceof Response) return body;
  const userId = await deatchUser(request, env);
  if (typeof userId === "number") return status(userId);
  const wanted = parseRequest(body);
  if (!wanted) return status(400);
  const dayKey = `translations:${userId}:${new Date().toISOString().slice(0, 10)}`;
  const used = Number(await env.STORE.get(dayKey)) || 0;
  if (used >= DAILY_TRANSLATIONS) return status(429);
  await env.STORE.put(dayKey, String(used + 1), { expirationTtl: DAY_TTL_S });
  let answer: unknown;
  try {
    answer = await env.AI.run(MODEL, modelInput(wanted));
  } catch (e) {
    console.error(`translate failed: ${String(e)}`);
    return status(502);
  }
  const translation = parseAnswer(answer);
  if (!translation) {
    console.error("translate failed: unreadable answer");
    return status(502);
  }
  return Response.json(translation);
}

async function saveConfig(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request, env.CONFIG_LIMIT);
  if (body instanceof Response) return body;
  const refused = await maintainer(request, env);
  if (refused) return status(refused);
  const saved = parseConfig(body);
  if (!saved) return status(400);
  await env.STORE.put(CONFIG_KEY, JSON.stringify(saved));
  configCache.delete(env.STORE);
  if (env.STATS_WEBHOOK) {
    await postToDiscord(env.STATS_WEBHOOK, {
      content: describeConfig(saved),
      allowed_mentions: { parse: [] },
    });
  }
  return status(204);
}

async function query(env: Env, token: string, sql: string): Promise<Row[]> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${env.ACCOUNT_ID}/analytics_engine/sql`;
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: sql,
  });
  if (!response.ok) {
    throw new Error(
      `stats query failed: ${response.status} ${await response.text()}`,
    );
  }
  return ((await response.json()) as { data: Row[] }).data;
}

async function postStats(env: Env, cron: string, now: Date): Promise<void> {
  const stats = SCHEDULE[cron];
  if (!stats) {
    console.error(`stats skipped: no report for cron ${cron}`);
    return;
  }
  if (!env.ANALYTICS_TOKEN || !env.STATS_WEBHOOK) {
    console.error("stats skipped: ANALYTICS_TOKEN or STATS_WEBHOOK missing");
    return;
  }
  const token = env.ANALYTICS_TOKEN;
  const { current, previous } = stats.periods(now);
  const [results, before] = await Promise.all([
    periodResults(env, token, stats.queries(current)),
    periodResults(env, token, stats.queries(previous)),
  ]);
  const text = stats.text(results, before, current);
  outcome(await postToDiscord(env.STATS_WEBHOOK, statsMessage(text)));
}

async function periodResults(
  env: Env,
  token: string,
  queries: Record<string, string>,
): Promise<Results<string>> {
  const entries = await Promise.all(
    Object.entries(queries).map(
      async ([name, sql]) => [name, await query(env, token, sql)] as const,
    ),
  );
  return Object.fromEntries(entries);
}

const POST_ROUTES: Record<string, (r: Request, e: Env) => Promise<Response>> = {
  "/v1/feedback": sendFeedback,
  "/v1/errors": sendError,
  "/v1/usage": sendUsage,
  "/v1/translate": translate,
};

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const { pathname } = new URL(request.url);
    if (pathname === "/v1/config") {
      if (request.method === "GET") return config(env);
      return request.method === "PUT" ? saveConfig(request, env) : status(405);
    }
    if (pathname === "/v1/update") {
      return request.method === "GET"
        ? latestRelease(request, env)
        : status(405);
    }
    const route = POST_ROUTES[pathname];
    if (!route) return status(404);
    if (request.method !== "POST") return status(405);
    return route(request, env);
  },
  scheduled(
    event: { cron: string },
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void },
  ): void {
    ctx.waitUntil(postStats(env, event.cron, new Date()));
  },
};
