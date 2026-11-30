import { bttvUser } from "../cosmetics/index.ts";
import { providerEmotes } from "../preferences/index.ts";
import { type EmoteMap, emoteMap } from "./emoteMap.ts";

export function personalEmotes(userId: string): EmoteMap | undefined {
  if (!providerEmotes("betterTtv")) return undefined;
  const emotes = bttvUser(userId)?.emotes;
  return emotes?.length ? emoteMap([emotes]) : undefined;
}
