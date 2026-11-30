import { createStore, reconcile } from "solid-js/store";
import type { BttvUserUpdated } from "../../shared/types/index.ts";
import { providerEmotes } from "../preferences/index.ts";
import { type EmoteMap, emoteMap } from "./emoteMap.ts";

const [byUser, setByUser] = createStore<Record<string, EmoteMap | undefined>>(
  {},
);

export function personalEmotes(userId: string): EmoteMap | undefined {
  return providerEmotes("betterTtv") ? byUser[userId] : undefined;
}

export function update({ userId, emotes }: BttvUserUpdated): void {
  setByUser(
    userId,
    emotes.length > 0 ? reconcile(emoteMap([emotes])) : undefined,
  );
}
