import { expect, test } from "vite-plus/test";
import {
  activeMinute,
  activeDays,
  count,
  crashedDay,
  dayOf,
  type DayRecord,
  dayMetrics,
  fromStored,
  hourOf,
  installDays,
  installMonths,
  nextToSend,
  runFrom,
  unsent,
  update,
} from "./days.ts";

const used = (r: DayRecord): DayRecord => ({ ...r, active: true });

test("a day counts each event, and only past unsent days are ready", () => {
  let days = update([], "2026-12-01", count("chat.messages_sent"));
  days = update(days, "2026-12-01", count("chat.messages_sent"));
  days = update(days, "2026-12-02", used);
  expect(days[0]?.counters).toStrictEqual({ "chat.messages_sent": 2 });
  expect(unsent(days, "2026-12-02").map((d) => d.day)).toStrictEqual([
    "2026-12-01",
  ]);
  days = update(days, "2026-12-01", (r) => ({ ...r, sent: true }));
  expect(unsent(days, "2026-12-03").map((d) => d.day)).toStrictEqual([
    "2026-12-02",
  ]);
});

test("idle days before the next used day are skipped, today waits", () => {
  let days = update([], "2026-12-01", count("chat.messages_sent"));
  days = update(days, "2026-12-02", used);
  days = update(days, "2026-12-03", count("chat.messages_sent"));
  days = update(days, "2026-12-04", used);
  const { skipped, next } = nextToSend(days, "2026-12-04");
  expect(skipped).toStrictEqual(["2026-12-01"]);
  expect(next?.day).toBe("2026-12-02");
  const later = update(days, "2026-12-02", (r) => ({ ...r, sent: true }));
  expect(nextToSend(later, "2026-12-04")).toStrictEqual({
    skipped: ["2026-12-01", "2026-12-03"],
    next: null,
  });
});

test("stickiness counts used days in the window before a day", () => {
  let days = update([], "2026-12-01", used);
  days = update(days, "2026-12-05", used);
  days = update(days, "2026-12-09", used);
  expect(activeDays(days, "2026-12-09", 7)).toBe(2);
  expect(activeDays(days, "2026-12-09", 28)).toBe(3);
});

test("a day becomes quantities, counters and the crash flag", () => {
  let days = update([], "2026-12-01", used);
  days = update(days, "2026-12-01", count("moderation.actions"));
  const metrics = dayMetrics(days, days[0]!);
  expect(metrics.quantity["engagement.days_used_7d"]).toBe(1);
  expect(metrics.counter).toStrictEqual({
    "moderation.actions": 1,
    "app.errors": 0,
  });
  expect(metrics.boolean).toStrictEqual({
    "app.crashed": false,
    "stream.went_live": false,
  });
});

test("install age is counted in whole months and days", () => {
  const now = Date.parse("2026-12-31T12:00:00Z");
  expect(installMonths("2026-10-15T12:00:00Z", now)).toBe(2);
  expect(installMonths("2010-01-01T00:00:00Z", now)).toBe(99);
  expect(installDays("2026-12-28T12:00:00Z", now)).toBe(3);
  expect(installDays("", now)).toBe(0);
});

test("days saved by an older version get the fields added since", () => {
  const old = { day: "2026-12-01", active: true } as Parameters<
    typeof fromStored
  >[0];
  const day = fromStored(old);
  expect(day.active).toBe(true);
  expect(day.labeled).toStrictEqual({});
  expect(day.wentLive).toBe(false);
});

test("an active minute marks the day used and counts it under its local hour", () => {
  const evening = new Date(2026, 11, 1, 21, 5);
  let days = update([], dayOf(evening), activeMinute(hourOf(evening)));
  days = update(days, dayOf(evening), activeMinute(hourOf(evening)));
  expect(hourOf(new Date(2026, 11, 1, 7, 0))).toBe("07");
  expect(days[0]).toMatchObject({
    day: "2026-12-01",
    active: true,
    minutes: 2,
    labeled: { "engagement.active_hours": { "21": 2 } },
  });
});

test("a run that ended in a Windows shutdown is not a crash", () => {
  const run = { day: "2026-12-07", startedAt: 1_000 };
  expect(crashedDay(run, 2_000)).toBeNull();
  expect(crashedDay(run, 500)).toBe("2026-12-07");
  expect(crashedDay(run, null)).toBe("2026-12-07");
  expect(crashedDay(null, null)).toBeNull();
});

test("the running note is read in its new and old shapes", () => {
  const run = { day: "2026-12-07", startedAt: 1_000 };
  expect(runFrom(JSON.stringify(run))).toStrictEqual(run);
  expect(runFrom("2026-12-07")).toStrictEqual({
    day: "2026-12-07",
    startedAt: Date.parse("2026-12-07"),
  });
  expect(runFrom(null)).toBeNull();
  expect(runFrom("{broken")).toBeNull();
});
