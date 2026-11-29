import { expect, test } from "vite-plus/test";
import { type Affinity, orderLive } from "./recommend.ts";

const NOW = Date.parse("2026-11-29T20:00:00Z");
const HOUR_AGO = "2026-11-29T19:00:00Z";

const live = (id: string, viewerCount: number, startedAt = HOUR_AGO) => ({
  user: { id },
  viewerCount,
  startedAt,
});

const none: Affinity = {
  pinned: new Set(),
  messages: {},
};

const ids = (streams: { user: { id: string } }[]) =>
  streams.map((s) => s.user.id);

test("viewers order is plain viewer count", () => {
  const streams = [live("small", 10), live("big", 9000)];
  expect(ids(orderLive(streams, "viewers", none, NOW))).toEqual([
    "big",
    "small",
  ]);
});

test("recommended puts channels you take part in above bigger ones", () => {
  const streams = [live("big", 50_000), live("mine", 40), live("other", 300)];
  const affinity = { ...none, messages: { mine: 12 } };
  expect(ids(orderLive(streams, "recommended", affinity, NOW))).toEqual([
    "mine",
    "big",
    "other",
  ]);
});

test("recommended falls back to viewers when nothing else is known", () => {
  const streams = [live("a", 100), live("b", 5000)];
  expect(ids(orderLive(streams, "recommended", none, NOW))).toEqual(["b", "a"]);
});

test("a channel that just went live gets a lift that fades over half an hour", () => {
  const justNow = live("new", 20, "2026-11-29T19:58:00Z");
  const settled = live("new", 20, "2026-11-29T19:00:00Z");
  const rival = live("rival", 2000);
  expect(ids(orderLive([rival, justNow], "recommended", none, NOW))).toEqual([
    "new",
    "rival",
  ]);
  expect(ids(orderLive([rival, settled], "recommended", none, NOW))).toEqual([
    "rival",
    "new",
  ]);
});

test("pinned channels rise above bigger ones", () => {
  const streams = [live("big", 9000), live("pin", 5)];
  const affinity = { ...none, pinned: new Set(["pin"]) };
  expect(ids(orderLive(streams, "recommended", affinity, NOW))).toEqual([
    "pin",
    "big",
  ]);
});
