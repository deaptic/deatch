import { startOfDay } from "../../shared/time.ts";

const COMING_UP_MS = 7 * 24 * 60 * 60 * 1000;

export function comingUp<T extends { start: string }>(
  streams: readonly T[],
  now: number,
): T[] {
  const startOf = (stream: T) => Date.parse(stream.start);
  return streams
    .filter((stream) => {
      const start = startOf(stream);
      return start >= now && start < now + COMING_UP_MS;
    })
    .sort((a, b) => startOf(a) - startOf(b));
}

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_DAYS = 7;

export const weekStart = (now: number) =>
  startOfDay(now) - (WEEK_DAYS - 1) * DAY_MS;

const LATEST_LIVE = 3;

export function latestLive<T extends { startedAt: string }>(
  streams: readonly T[],
): T[] {
  const startOf = (stream: T) => Date.parse(stream.startedAt);
  return [...streams]
    .sort((x, y) => startOf(y) - startOf(x))
    .slice(0, LATEST_LIVE);
}

type Viewed = { broadcasterId: string; views: number };

const byViews = (a: Viewed, b: Viewed) => b.views - a.views;

const PER_CHANNEL = 2;
const CAPPED_FROM_CHANNELS = 3;

export function topByViews<T extends Viewed>(items: readonly T[]): T[] {
  const sorted = [...items].sort(byViews);
  const channels = new Set(items.map((item) => item.broadcasterId)).size;
  if (channels < CAPPED_FROM_CHANNELS) return sorted;
  const taken = new Map<string, number>();
  return sorted.filter((item) => {
    const count = taken.get(item.broadcasterId) ?? 0;
    taken.set(item.broadcasterId, count + 1);
    return count < PER_CHANNEL;
  });
}

const HOME_CHANNELS = 40;

export function homeChannels(
  ...groups: readonly (readonly string[])[]
): string[] {
  return [...new Set(groups.flat())].slice(0, HOME_CHANNELS);
}

const ROW_TILES = 3;

export function tileRows(count: number): number[] {
  if (count <= 0) return [];
  if (count <= ROW_TILES) return [count];
  const first = Math.ceil(count / 2);
  return [first, count - first];
}
