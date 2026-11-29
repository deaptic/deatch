import type { LiveOrder } from "../../shared/liveOrder.ts";

export type Affinity = {
  pinned: ReadonlySet<string>;
  messages: Readonly<Record<string, number>>;
};

type Live = { user: { id: string }; viewerCount: number; startedAt: string };

const FRESH_MS = 30 * 60_000;

const WEIGHTS = {
  pinned: 4,
  messages: 2,
  fresh: 1,
  viewers: 0.1,
};

function freshness(startedAt: string, now: number): number {
  return Math.max(0, 1 - (now - Date.parse(startedAt)) / FRESH_MS);
}

export function recommendScore(
  stream: Live,
  affinity: Affinity,
  now: number,
): number {
  const id = stream.user.id;
  return (
    WEIGHTS.pinned * (affinity.pinned.has(id) ? 1 : 0) +
    WEIGHTS.messages * Math.log1p(affinity.messages[id] ?? 0) +
    WEIGHTS.fresh * freshness(stream.startedAt, now) +
    WEIGHTS.viewers * Math.log10(1 + stream.viewerCount)
  );
}

export function orderLive<T extends Live>(
  streams: readonly T[],
  order: LiveOrder,
  affinity: Affinity,
  now: number,
): T[] {
  if (order === "viewers") {
    return [...streams].sort((a, b) => b.viewerCount - a.viewerCount);
  }
  const scored = streams.map((stream) => ({
    stream,
    score: recommendScore(stream, affinity, now),
  }));
  return scored.sort((a, b) => b.score - a.score).map(({ stream }) => stream);
}
