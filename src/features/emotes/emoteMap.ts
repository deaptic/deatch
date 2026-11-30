import type { EmoteEntry } from "../../shared/types/index.ts";

export type EmoteMap = Record<string, EmoteEntry>;

export function emoteMap(lists: readonly (readonly EmoteEntry[])[]): EmoteMap {
  const map: EmoteMap = Object.create(null);
  for (const list of lists) for (const e of list) map[e.name] = e;
  return map;
}

export function layered(base: EmoteMap, top: EmoteMap): EmoteMap {
  return Object.assign(Object.create(base), top);
}
