import { expect, test } from "vite-plus/test";
import {
  topByViews,
  tileRows,
  homeChannels,
  comingUp,
  latestLive,
  weekStart,
} from "./model.ts";

test("coming up keeps the next 7 days, soonest first", () => {
  const now = Date.parse("2026-11-27T12:00:00Z");
  const at = (start: string) => ({ start });
  expect(
    comingUp(
      [
        at("2026-11-30T20:00:00Z"),
        at("2026-11-27T11:00:00Z"),
        at("2026-12-05T13:00:00Z"),
        at("2026-11-27T15:00:00Z"),
      ],
      now,
    ),
  ).toEqual([at("2026-11-27T15:00:00Z"), at("2026-11-30T20:00:00Z")]);
});

test("the week covers today and the 6 days before it", () => {
  const now = new Date(2026, 10, 27, 15, 30).getTime();
  expect(weekStart(now)).toBe(new Date(2026, 10, 21).getTime());
});

test("the three latest streams to start, newest first", () => {
  const at = (startedAt: string) => ({ startedAt });
  expect(
    latestLive([
      at("2026-11-27T09:00:00Z"),
      at("2026-11-27T11:50:00Z"),
      at("2026-11-27T10:30:00Z"),
      at("2026-11-27T11:15:00Z"),
    ]),
  ).toEqual([
    at("2026-11-27T11:50:00Z"),
    at("2026-11-27T11:15:00Z"),
    at("2026-11-27T10:30:00Z"),
  ]);
});

test("home channels keep the group order, drop repeats and stop at 40", () => {
  expect(homeChannels(["a", "b"], ["b", "c"], ["a", "d"])).toEqual([
    "a",
    "b",
    "c",
    "d",
  ]);
  const many = Array.from({ length: 60 }, (_, i) => String(i));
  expect(homeChannels(many)).toHaveLength(40);
});

test("small emote tiles split into at most two full rows", () => {
  expect([0, 1, 2, 3, 4, 5, 6].map(tileRows)).toEqual([
    [],
    [1],
    [2],
    [3],
    [2, 2],
    [3, 2],
    [3, 3],
  ]);
});

test("top clips go by views, two per channel once three channels have clips", () => {
  const clip = (id: string, broadcasterId: string, views: number) => ({
    id,
    broadcasterId,
    views,
  });
  const ids = (clips: ReturnType<typeof clip>[]) =>
    topByViews(clips).map((c) => c.id);
  expect(
    ids([
      clip("a1", "a", 900),
      clip("a2", "a", 800),
      clip("b1", "b", 100),
      clip("a3", "a", 700),
      clip("c1", "c", 300),
    ]),
  ).toEqual(["a1", "a2", "c1", "b1"]);
  expect(
    ids([clip("a1", "a", 900), clip("a3", "a", 700), clip("a2", "a", 800)]),
  ).toEqual(["a1", "a2", "a3"]);
});
