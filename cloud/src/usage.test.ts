import { expect, test } from "vite-plus/test";
import { dataPoints, UsageSchema } from "./usage.ts";

const parseUsage = (body: unknown) => UsageSchema.safeParse(body).data ?? null;
const valid = {
  ping: { day: "2026-12-01" },
  client: {
    app_version: "0.6.0",
    windows: "Windows 11 Pro",
    language: "fi",
    twitch_status: "affiliate",
    months_since_install: 3,
  },
  metrics: {
    quantity: { "engagement.active_minutes": 45 },
    counter: { "chat.messages_sent": 37, "made.up": 5 },
    boolean: { "app.crashed": true, "chat.messages_sent": true },
    labeled_counter: { "promo.clicked": { feedback: 1 } },
    labeled_quantity: { "onboarding.first_use_day": { "widget.saved": 12 } },
    labeled_string: {
      "settings.changed": { "feed.density": "comfortable", "bad label!": "x" },
    },
  },
};

test("keeps only declared metrics of the right type, with the client context", () => {
  const usage = parseUsage(valid)!;
  expect(usage.client).toStrictEqual([
    "2026-12-01",
    "0.6.0",
    "Windows 11 Pro",
    "fi",
    "affiliate",
    "3",
  ]);
  expect(usage.rows).toStrictEqual([
    { metric: "chat.messages_sent", label: "", text: "", number: 37 },
    { metric: "engagement.active_minutes", label: "", text: "", number: 45 },
    { metric: "app.crashed", label: "", text: "", number: 1 },
    { metric: "promo.clicked", label: "feedback", text: "", number: 1 },
    {
      metric: "onboarding.first_use_day",
      label: "widget.saved",
      text: "",
      number: 12,
    },
    {
      metric: "settings.changed",
      label: "feed.density",
      text: "comfortable",
      number: 1,
    },
  ]);
  expect(parseUsage({ ...valid, ping: { day: "yesterday" } })).toBeNull();
});

test("each value becomes one row with the context after it", () => {
  const points = dataPoints(parseUsage(valid)!);
  expect(points[0]).toStrictEqual({
    blobs: [
      "chat.messages_sent",
      "",
      "",
      "2026-12-01",
      "0.6.0",
      "Windows 11 Pro",
      "fi",
      "affiliate",
      "3",
    ],
    doubles: [37],
    indexes: ["chat.messages_sent"],
  });
  expect(points.at(-1)?.indexes).toStrictEqual([
    "settings.changed:feed.density",
  ]);
});
