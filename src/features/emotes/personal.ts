import { bttvUser } from "../cosmetics/index.ts";
import { providerSetting } from "../preferences/index.ts";
import { type EmoteMap, emoteMap } from "./emoteMap.ts";

export function personalEmotes(userId: string): EmoteMap | undefined {
  if (!providerSetting("betterTtv", "emotes")) return undefined;
  const emotes = bttvUser(userId)?.emotes;
  return emotes?.length ? emoteMap([emotes]) : undefined;
}
