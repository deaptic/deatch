import { bttvUser, sevenTvPersonalSet } from "../cosmetics/index.ts";
import { providerSetting } from "../preferences/index.ts";
import { type EmoteMap, emoteMap } from "./emoteMap.ts";
import { personalSet } from "./sevenTvPersonal.ts";

function sevenTvEmotes(userId: string) {
  if (!providerSetting("sevenTv", "emotes")) return [];
  const setId = sevenTvPersonalSet(userId);
  return setId ? personalSet(setId) : [];
}

function bttvEmotes(userId: string) {
  if (!providerSetting("betterTtv", "emotes")) return [];
  return bttvUser(userId)?.emotes ?? [];
}

export function personalEmotes(userId: string): EmoteMap | undefined {
  const emotes = [...sevenTvEmotes(userId), ...bttvEmotes(userId)];
  return emotes.length ? emoteMap([emotes]) : undefined;
}
