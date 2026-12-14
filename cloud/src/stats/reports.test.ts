import { expect, test } from "vite-plus/test";
import { daily } from "./daily.ts";
import { statsMessage } from "./format.ts";
import { monthly } from "./monthly.ts";
import type { Results, StatsReport } from "./report.ts";
import { weekly } from "./weekly.ts";

const emptyOf = <K extends string>(stats: StatsReport<K>): Results<K> => {
  const keys = Object.keys(
    stats.queries({ first: "2026-11-01", last: "2026-11-30" }),
  );
  return Object.fromEntries(
    keys.map((key) => [key, []]),
  ) as unknown as Results<K>;
};

test("the daily report shows the day's health by version", () => {
  const empty = emptyOf(daily);
  const text = daily.text(
    {
      ...empty,
      users: [{ value: 19 }],
      minutes: [{ value: 47.6 }],
      streamers: [{ value: 3 }],
      hours: [
        { label: "20", count: 60 },
        { label: "21", count: 40 },
      ],
      unreachable: [
        { label: "ffzGetGlobalEmotes", count: 14 },
        { label: "seventvGetChannelEmotes", count: 2 },
      ],
      refused: [{ label: "sendShoutout 429", count: 5 }],
      versions: [
        { version: "0.5.2", metric: "engagement.active_minutes", pings: 2 },
        { version: "0.6.0", metric: "engagement.active_minutes", pings: 17 },
        { version: "0.6.0", metric: "app.crashed", total: 1 },
        { version: "0.6.0", metric: "app.errors", total: 29 },
      ],
    },
    { ...empty, users: [{ value: 22 }], minutes: [{ value: 46 }] },
    { first: "2026-12-05", last: "2026-12-05" },
  );
  expect(text).toContain("Sat 2026-12-05, change from the Sat before");
  expect(text).toContain("Users            19 (-3)");
  expect(text).toContain("Minutes          48 per user (+2)");
  expect(text).toContain("Streamers        3 (+3)");
  expect(text).toContain("Busiest hours    20:00 60% · 21:00 40%");
  expect(text).toContain(
    "Couldn't reach   ffzGetGlobalEmotes 14 users (+14) · seventvGetChannelEmotes 2 users (+2)",
  );
  expect(text).toContain("Twitch refused   sendShoutout 429 5 users (+5)");
  expect(text).toContain("  0.6.0   17   1   29\n  0.5.2   2    0   0");
});

test("the weekly report shows people, weekdays, hours, features, promos and settings", () => {
  const empty = emptyOf(weekly);
  const text = weekly.text(
    {
      ...empty,
      daily: [
        { day: "2026-12-01", users: "10" },
        { day: "2026-12-02", users: "14" },
      ],
      people: [{ value: 7.6 }],
      minutes: [{ value: 41.7 }],
      streamers: [{ value: "6" }],
      stickiness: [{ value: 4.25 }],
      crashed: [{ value: 0.02 }],
      hours: [
        { label: "21", count: 50 },
        { label: "20", count: 30 },
        { label: "09", count: 15 },
        { label: "10", count: 5 },
      ],
      features: [{ metric: "chat.messages_sent", times: "300" }],
      promos: [
        { promo: "feedback", metric: "promo.shown", times: "40" },
        { promo: "feedback", metric: "promo.clicked", times: "6" },
        { promo: "joinChats", metric: "promo.dismissed", times: "2" },
      ],
      settings: [{ setting: "appearance.theme", value: "dark", people: "5" }],
    },
    {
      ...empty,
      daily: [{ day: "2026-11-24", users: "8" }],
      people: [{ value: 5 }],
      minutes: [{ value: 42 }],
      streamers: [{ value: "1" }],
    },
    { first: "2026-11-30", last: "2026-12-06" },
  );
  expect(text).toContain(
    "Daily users      Mon 0 · Tue 10 · Wed 14 · Thu 0 · Fri 0 · Sat 0 · Sun 0",
  );
  expect(text).toContain("People           about 8 (+3)");
  expect(text).toContain("Minutes a day    42 per user (same)");
  expect(text).toContain("Streamers        3 a day on average (+2)");
  expect(text).toContain("Days used of 7   4.3 on average (+4.3)");
  expect(text).toContain(
    "Busiest hours    21:00 50% · 20:00 30% · 09:00 15%\n",
  );
  expect(text).toContain("Crashed days     2% (+2 pt)");
  expect(text).toContain("chat.messages_sent   300   12.5");
  expect(text).toContain("feedback    40   6   0   15%");
  expect(text).toContain("joinChats   0    0   2   -");
  expect(text).toContain("appearance.theme = dark   5");
});

test("the monthly report shows growth, audience and first use", () => {
  const empty = emptyOf(monthly);
  const text = monthly.text(
    {
      ...empty,
      people: [{ value: 120.4 }],
      usersPerDay: [{ value: 41.26 }],
      newInstalls: [{ value: 25 }],
      stickiness: [{ value: 9.2 }],
      status: [
        { label: "none", count: 3 },
        { label: "affiliate", count: 1 },
      ],
      age: [{ label: "0", count: 1 }],
      firstUse: [{ feature: "channel.opened", installs: 24, days: 0.125 }],
    },
    { ...empty, people: [{ value: 102 }], usersPerDay: [{ value: 35 }] },
    { first: "2026-11-01", last: "2026-11-30" },
  );
  expect(text).toContain("November 2026, change from the month before");
  expect(text).toContain("People           about 120 (+18)");
  expect(text).toContain("New installs     25 (+25)");
  expect(text).toContain("Users a day      41.3 on average (+6.3)");
  expect(text).toContain("Twitch status    none 75% · affiliate 25%");
  expect(text).toContain("Install age      0 mo 100%");
  expect(text).toContain("channel.opened   24   0.1");
});

test("a period with no pings says so instead of failing", () => {
  const period = { first: "2026-11-30", last: "2026-12-06" };
  for (const stats of [daily, weekly, monthly] as StatsReport<string>[]) {
    const empty = emptyOf(stats);
    expect(stats.text(empty, empty, period)).toContain("no data");
  }
});

test("the Discord message stays under the length limit", () => {
  const { content } = statsMessage("x".repeat(5000));
  expect(content.length).toBeLessThanOrEqual(1990);
  expect(content.startsWith("```\n")).toBe(true);
});
