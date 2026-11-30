import { afterEach, expect, test, vi } from "vite-plus/test";
import worker, { type Env } from "./index.ts";

const body = JSON.stringify({
  kind: "feature",
  message: "Dark mode for widgets",
  appVersion: "0.5.1",
  os: "Windows 11",
  language: "en-US",
});

const env = (allowed = true): Env => ({
  DISCORD_WEBHOOK: "https://discord.test/hook",
  FEEDBACK_LIMIT: { limit: () => Promise.resolve({ success: allowed }) },
});

const post = (text: string, path = "/v1/feedback") =>
  new Request(`https://cloud.test${path}`, { method: "POST", body: text });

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
