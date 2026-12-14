import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import { discordMessage, type Feedback, FeedbackSchema } from "./feedback.ts";
import {
  type ErrorReport,
  ErrorReportSchema,
  newPost,
  repeatLine,
} from "./errors.ts";
import {
  type DataPoint,
  dataPoints,
  type Usage,
  UsageSchema,
} from "./usage.ts";
import { updatesPaused } from "./update.ts";
import {
  type Results,
  type Row,
  SCHEDULE,
  statsMessage,
} from "./stats/index.ts";
import { DEVELOPER_ID } from "../../src/shared/remote.ts";
import { type Config, ConfigSchema, describeConfig } from "./config.ts";
import {
  DAILY_TRANSLATIONS,
  MODEL,
  modelInput,
  parseAnswer,
  type TranslateRequest,
  TranslateRequestSchema,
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

async function allowed(limit: RateLimit, request: Request): Promise<boolean> {
  const caller = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const { success } = await limit.limit({ key: caller });
  return success;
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

async function sendFeedback(feedback: Feedback, env: Env): Promise<Response> {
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

async function sendError(
  report: ErrorReport,
  request: Request,
  env: Env,
): Promise<Response> {
  const thread = await env.STORE.get(`post:${report.fingerprint}`);
  return thread
    ? addRepeat(report, thread, env)
    : openPost(report, request, env);
}

function sendUsage(usage: Usage, env: Env): Response {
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

async function latestRelease(env: Env): Promise<Response> {
  if (updatesPaused(await storedConfig(env.STORE))) {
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

const ValidatedSchema = z.object({
  user_id: z.string().min(1),
  client_id: z.string().min(1),
});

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
  const validated = ValidatedSchema.safeParse(await checked.json()).data;
  if (!validated) return null;
  const identity = {
    userId: validated.user_id,
    clientId: validated.client_id,
    at: now,
  };
  identities.set(key, identity);
  return identity;
}

async function deatchUser(
  request: Request,
  env: Env,
): Promise<string | 401 | 403> {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return 401;
  const identity = await identify(token);
  if (!identity) return 401;
  return identity.clientId === env.TWITCH_CLIENT_ID ? identity.userId : 403;
}

async function translate(
  wanted: TranslateRequest,
  userId: string,
  env: Env,
): Promise<Response> {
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

async function saveConfig(saved: Config, env: Env): Promise<Response> {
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

type App = { Bindings: Env; Variables: { userId: string } };

type LimitName = {
  [K in keyof Env]-?: Env[K] extends RateLimit ? K : never;
}[keyof Env];

const limited = (name: LimitName) =>
  createMiddleware<App>(async (c, next) => {
    if (!(await allowed(c.env[name], c.req.raw))) return c.body(null, 429);
    await next();
  });

const sized = bodyLimit({
  maxSize: MAX_BODY,
  onError: (c) => c.body(null, 413),
});

const valid = <T extends z.ZodType>(schema: T) =>
  zValidator("json", schema, (result, c) => {
    if (!result.success) return c.body(null, 400);
  });

const signedIn = createMiddleware<App>(async (c, next) => {
  const userId = await deatchUser(c.req.raw, c.env);
  if (typeof userId === "number") return c.body(null, userId);
  c.set("userId", userId);
  await next();
});

const developer = createMiddleware<App>(async (c, next) => {
  if (c.var.userId !== DEVELOPER_ID) return c.body(null, 403);
  await next();
});

const app = new Hono<App>()
  .get("/v1/config", (c) => config(c.env))
  .put(
    "/v1/config",
    limited("CONFIG_LIMIT"),
    sized,
    signedIn,
    developer,
    valid(ConfigSchema),
    (c) => saveConfig(c.req.valid("json"), c.env),
  )
  .get("/v1/update", limited("UPDATE_LIMIT"), (c) => latestRelease(c.env))
  .post(
    "/v1/feedback",
    limited("FEEDBACK_LIMIT"),
    sized,
    valid(FeedbackSchema),
    (c) => sendFeedback(c.req.valid("json"), c.env),
  )
  .post(
    "/v1/errors",
    limited("ERROR_LIMIT"),
    sized,
    valid(ErrorReportSchema),
    (c) => sendError(c.req.valid("json"), c.req.raw, c.env),
  )
  .post("/v1/usage", limited("USAGE_LIMIT"), sized, valid(UsageSchema), (c) =>
    sendUsage(c.req.valid("json"), c.env),
  )
  .post(
    "/v1/translate",
    limited("TRANSLATE_LIMIT"),
    sized,
    signedIn,
    valid(TranslateRequestSchema),
    (c) => translate(c.req.valid("json"), c.var.userId, c.env),
  );

app.notFound((c) => c.body(null, 404));

export default {
  fetch: app.fetch,
  scheduled(
    event: { cron: string },
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void },
  ): void {
    ctx.waitUntil(postStats(env, event.cron, new Date()));
  },
};
