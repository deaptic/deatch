import { createStore, reconcile } from "solid-js/store";
import type { EmoteEntry, EmoteSetUpdated } from "../../shared/types/index.ts";
import * as emoteSetUpdate from "./setUpdate.ts";

const [sets, setSets] = createStore<Record<string, EmoteEntry[] | undefined>>(
  {},
);

export const personalSet = (setId: string): EmoteEntry[] => sets[setId] ?? [];

export function applyUpdate(update: EmoteSetUpdated): void {
  const next = emoteSetUpdate.apply(sets[update.id] ?? [], update);
  setSets(update.id, reconcile(next));
}

export function setPersonalSet(setId: string, emotes: EmoteEntry[]): void {
  setSets(setId, reconcile(emotes));
}
