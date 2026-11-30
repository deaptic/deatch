import { createStore } from "solid-js/store";
import type {
  SevenTvCosmeticCreated,
  SevenTvEntitlement,
} from "../../shared/types/index.ts";

export type SevenTvBadge = { title: string; url: string };

type Owned = { badge?: string };

const [badges, setBadges] = createStore<
  Record<string, SevenTvBadge | undefined>
>({});
const [owned, setOwned] = createStore<Record<string, Owned | undefined>>({});

export const sevenTvBadge = (userId: string): SevenTvBadge | undefined => {
  const id = owned[userId]?.badge;
  return id ? badges[id] : undefined;
};

export function rememberCosmetic({ cosmetic }: SevenTvCosmeticCreated): void {
  setBadges(cosmetic.id, { title: cosmetic.title, url: cosmetic.url });
}

export function rememberEntitlement({
  userId,
  refId,
  granted,
}: SevenTvEntitlement): void {
  if (granted) {
    setOwned(userId, (current) => ({ ...current, badge: refId }));
  } else if (owned[userId]?.badge === refId) {
    setOwned(userId, (current) => ({ ...current, badge: undefined }));
  }
}
