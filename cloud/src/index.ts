import { discordMessage, parseFeedback } from "./feedback.ts";

type RateLimit = {
  limit(options: { key: string }): Promise<{ success: boolean }>;
};

export type Env = {
  DISCORD_WEBHOOK: string;
  FEEDBACK_LIMIT: RateLimit;
  TAG_BUG?: string;
  TAG_FEATURE?: string;
  TAG_OTHER?: string;
};

const MAX_BODY = 8 * 1024;

const status = (code: number) => new Response(null, { status: code });

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function sendFeedback(request: Request, env: Env): Promise<Response> {
  const caller = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const { success } = await env.FEEDBACK_LIMIT.limit({ key: caller });
  if (!success) return status(429);
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY) return status(413);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return status(413);
  const feedback = parseFeedback(parseJson(raw));
  if (!feedback) return status(400);
  const posted = await fetch(env.DISCORD_WEBHOOK, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(
      discordMessage(feedback, {
        bug: env.TAG_BUG,
        feature: env.TAG_FEATURE,
        other: env.TAG_OTHER,
      }),
    ),
  });
  if (!posted.ok) console.error(`discord webhook failed: ${posted.status}`);
  return status(posted.ok ? 204 : 502);
}

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const { pathname } = new URL(request.url);
    if (pathname !== "/v1/feedback") return status(404);
    if (request.method !== "POST") return status(405);
    return sendFeedback(request, env);
  },
};
