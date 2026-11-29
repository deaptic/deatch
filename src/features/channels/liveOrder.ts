import {
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  on,
  untrack,
} from "solid-js";
import {
  LIVE_ORDER_PLACES,
  type LiveOrderPlace,
} from "../../shared/liveOrder.ts";
import { fromKeys } from "../../shared/fromKeys.ts";
import type { Stream } from "../../shared/types/index.ts";
import { liveOrder, pinnedChannels } from "../preferences/index.ts";
import { messagesLoaded, messagesThisWeek } from "./chatted.ts";
import { orderLive } from "./recommend.ts";
import { liveStreams } from "./streams.ts";

type Ranks = Record<LiveOrderPlace, ReadonlyMap<string, number>>;

const [ranks, setRanks] = createSignal<Ranks>(
  fromKeys(LIVE_ORDER_PLACES, () => new Map()),
);

function rank(place: LiveOrderPlace): ReadonlyMap<string, number> {
  const ordered = orderLive(
    liveStreams(),
    liveOrder(place),
    { pinned: new Set(pinnedChannels()), messages: messagesThisWeek() },
    Date.now(),
  );
  return new Map(ordered.map((s, i) => [s.user.id, i]));
}

export function inOrder<T extends Pick<Stream, "user">>(
  streams: readonly T[],
  place: LiveOrderPlace,
): T[] {
  const placeRanks = ranks()[place];
  const at = (s: T) => placeRanks.get(s.user.id) ?? Number.MAX_SAFE_INTEGER;
  return [...streams].sort((a, b) => at(a) - at(b));
}

export function start(): () => void {
  return createRoot((dispose) => {
    const liveIds = createMemo(() =>
      liveStreams()
        .map((s) => s.user.id)
        .sort()
        .join(","),
    );
    for (const place of LIVE_ORDER_PLACES) {
      createEffect(
        on(
          [liveIds, () => liveOrder(place), pinnedChannels, messagesLoaded],
          () =>
            setRanks((current) => ({
              ...current,
              [place]: untrack(() => rank(place)),
            })),
        ),
      );
    }
    return dispose;
  });
}
