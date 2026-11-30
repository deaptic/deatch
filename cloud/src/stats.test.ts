import { expect, test } from "vite-plus/test";
import {
  queries,
  report,
  type Results,
  weekBefore,
  statsMessage,
} from "./stats.ts";

const empty: Results = {
  daily: [],
  streamers: [],
  stickiness: [],
  crashed: [],
  status: [],
  versions: [],
  features: [],
  settings: [],
};

const week = { first: "2026-11-30", last: "2026-12-06" };

test("the week ends two days back so late pings have arrived", () => {
  expect(weekBefore(new Date("2026-12-08T06:00:00Z"))).toStrictEqual(week);
  expect(queries(week).daily).toContain(
    "blob4 >= '2026-11-30' AND blob4 <= '2026-12-06'",
  );
});

test("a week of pings becomes a readable summary", () => {
  const text = report(
    {
      ...empty,
      daily: [
        { day: "2026-12-01", users: "10" },
        { day: "2026-12-02", users: "14" },
      ],
      streamers: [{ value: "6" }],
      stickiness: [{ value: 4.25 }],
      crashed: [{ value: 0.02 }],
      status: [
        { label: "none", count: 3 },
        { label: "affiliate", count: 1 },
      ],
      features: [{ metric: "chat.messages_sent", days: "12", times: "300" }],
      settings: [{ setting: "appearance.theme", value: "dark", people: "5" }],
    },
    week,
  );
  expect(text).toContain("Daily users      10 · 14");
  expect(text).toContain("Streamers        3 a day on average");
  expect(text).toContain("Days used of 7   4.3 on average");
  expect(text).toContain("Twitch status    none 75% · affiliate 25%");
  expect(text).toContain("Crashed days     2%");
  expect(text).toContain("chat.messages_sent   12   300");
  expect(text).toContain("appearance.theme = dark   5");
});

test("no pings yet says so instead of failing", () => {
  const text = report(empty, week);
  expect(text).toContain("Daily users      no data");
  expect(text).toContain("Versions         no data");
});

test("the Discord message stays under the length limit", () => {
  const { content } = statsMessage("x".repeat(5000));
  expect(content.length).toBeLessThanOrEqual(1990);
  expect(content.startsWith("```\n")).toBe(true);
});
