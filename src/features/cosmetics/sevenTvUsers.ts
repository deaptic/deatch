import { createStore } from "solid-js/store";
import type {
  SevenTvCosmeticCreated,
  SevenTvEntitlement,
} from "../../shared/types/index.ts";

export type SevenTvBadge = { title: string; url: string };
export type { SevenTvPaint } from "../../shared/types/index.ts";
import type { SevenTvPaint } from "../../shared/types/index.ts";

type Kind = SevenTvEntitlement["kind"];

const [badges, setBadges] = createStore<
  Record<string, SevenTvBadge | undefined>
>({});
const [paints, setPaints] = createStore<
  Record<string, SevenTvPaint | undefined>
>({});
const [owned, setOwned] = createStore<
  Record<string, Partial<Record<Kind, string>> | undefined>
>({});

export const sevenTvBadge = (userId: string): SevenTvBadge | undefined => {
  const id = owned[userId]?.badge;
  return id ? badges[id] : undefined;
};

export const sevenTvPaint = (userId: string): SevenTvPaint | undefined => {
  const id = owned[userId]?.paint;
  return id ? paints[id] : undefined;
};

export const sevenTvPersonalSet = (userId: string): string | undefined =>
  owned[userId]?.emoteSet;

export function rememberCosmetic({ cosmetic }: SevenTvCosmeticCreated): void {
  if (cosmetic.kind === "badge") {
    setBadges(cosmetic.id, { title: cosmetic.title, url: cosmetic.url });
  } else {
    setPaints(cosmetic.id, cosmetic.style);
  }
}

export function rememberEntitlement({
  userId,
  kind,
  refId,
  granted,
}: SevenTvEntitlement): void {
  if (granted) {
    setOwned(userId, (current) => ({ ...current, [kind]: refId }));
  } else if (owned[userId]?.[kind] === refId) {
    setOwned(userId, (current) => ({ ...current, [kind]: undefined }));
  }
}
