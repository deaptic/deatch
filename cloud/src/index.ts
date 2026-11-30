import { discordMessage, parseFeedback } from "./feedback.ts";
import {
  type ErrorReport,
  newPost,
  parseReport,
  repeatLine,
} from "./errors.ts";
import { type DataPoint, dataPoints, parseUsage } from "./usage.ts";
import { offered, updateRule } from "./update.ts";
import {
  queries,
  report,
  type Results,
  type Row,
  sinceDay,
  statsMessage,
} from "./stats.ts";
import { UPDATE_BUCKET_HEADER } from "../../src/shared/update.ts";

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
  ACCOUNT_ID: string;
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
const STATS_DAYS = 7;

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
  const rule = updateRule(parseJson(await storedConfig(env.STORE)));
  if (!offered(rule, request.headers.get(UPDATE_BUCKET_HEADER))) {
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

async function postStats(env: Env, now: Date): Promise<void> {
  if (!env.ANALYTICS_TOKEN || !env.STATS_WEBHOOK) {
    console.error("stats skipped: ANALYTICS_TOKEN or STATS_WEBHOOK missing");
    return;
  }
  const token = env.ANALYTICS_TOKEN;
  const since = sinceDay(STATS_DAYS, now);
  const entries = await Promise.all(
    Object.entries(queries(since)).map(
      async ([name, sql]) => [name, await query(env, token, sql)] as const,
    ),
  );
  const text = report(
    Object.fromEntries(entries) as Results,
    STATS_DAYS,
    since,
  );
  outcome(await postToDiscord(env.STATS_WEBHOOK, statsMessage(text)));
}

const POST_ROUTES: Record<string, (r: Request, e: Env) => Promise<Response>> = {
  "/v1/feedback": sendFeedback,
  "/v1/errors": sendError,
  "/v1/usage": sendUsage,
};

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const { pathname } = new URL(request.url);
    if (pathname === "/v1/config") {
      return request.method === "GET" ? config(env) : status(405);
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
    _event: unknown,
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void },
  ): void {
    ctx.waitUntil(postStats(env, new Date()));
  },
};
