import { firstByName, type TypeableEmote } from "./typeable.ts";
import { createSignal } from "solid-js";
import type {
  Emote,
  EmoteEntry,
  User,
  UserEmote,
} from "../../shared/types/index.ts";
import { type EmoteMap, emoteMap } from "./emoteMap.ts";
import {
  channelSections,
  dedupeById,
  type EmoteSection,
  globalSections,
  usableIn,
} from "./emoteSections.ts";
import { isShown } from "./emoteSource.ts";
import { knownUser, user } from "../users/index.ts";
import { personalEmotes } from "./personal.ts";
import { providerSetting } from "../preferences/index.ts";
import type { ExternalProvider } from "../../shared/externalProviders.ts";

export type { EmoteUse } from "./emoteUsage.ts";
import type { EmoteUse } from "./emoteUsage.ts";

export type FavoriteEmote = { value: string; url: string; label: string };

export const [favorites, setFavorites] = createSignal<FavoriteEmote[]>([]);
export const [emoteUses, setEmoteUses] = createSignal<EmoteUse[]>([]);

export const [globalEmotes, setGlobalEmotes] = createSignal<Emote[]>([]);
export const [userEmotes, setUserEmotes] = createSignal<UserEmote[]>([]);
export const [followerEmotes, setFollowerEmotes] = createSignal<UserEmote[]>(
  [],
);

export function usableUserEmotes(): UserEmote[] {
  return dedupeById([...userEmotes(), ...followerEmotes()]);
}
export const shownEmotes = (
  provider: ExternalProvider,
  emotes: EmoteEntry[],
): EmoteEntry[] => (providerSetting(provider, "emotes") ? emotes : []);

function providerSignal(provider: ExternalProvider) {
  const [all, set] = createSignal<EmoteEntry[]>([]);
  return [() => shownEmotes(provider, all()), set] as const;
}

export const [sevenTvGlobal, setSevenTvGlobal] = providerSignal("sevenTv");
export const [bttvGlobal, setBttvGlobal] = providerSignal("betterTtv");
export const [ffzGlobal, setFfzGlobal] = providerSignal("frankerFaceZ");
export const [sevenTvChannel, setSevenTvChannel] = providerSignal("sevenTv");
export const [bttvChannel, setBttvChannel] = providerSignal("betterTtv");
export const [ffzChannel, setFfzChannel] = providerSignal("frankerFaceZ");

export const [thirdPartyEmoteMap, setThirdPartyEmoteMap] =
  createSignal<EmoteMap>(emoteMap([]));

export function usableFavorites(broadcaster: User | null): FavoriteEmote[] {
  const usable = usableIn([
    ...computeChannelSections(broadcaster),
    ...computeGlobalSections(broadcaster),
  ]);
  return favorites().filter((f) => usable(f.value));
}

export function clearChannelEmotes() {
  setFollowerEmotes([]);
  setSevenTvChannel([]);
  setBttvChannel([]);
  setFfzChannel([]);
}

export function computeChannelSections(
  broadcaster: User | null,
): EmoteSection[] {
  return channelSections(broadcaster, usableUserEmotes(), {
    sevenTv: sevenTvChannel(),
    bttv: bttvChannel(),
    ffz: ffzChannel(),
  });
}

export function computeGlobalSections(
  broadcaster: User | null,
): EmoteSection[] {
  return globalSections(
    broadcaster,
    usableUserEmotes(),
    globalEmotes(),
    { sevenTv: sevenTvGlobal(), bttv: bttvGlobal(), ffz: ffzGlobal() },
    (id) => knownUser(id)?.displayName,
  );
}

export function typeableEmotes(): Record<string, TypeableEmote> {
  const own = user();
  const personal = own ? personalEmotes(own.id) : undefined;
  return firstByName([
    ["BetterTTV", Object.values(personal ?? {})],
    ["7TV", sevenTvChannel()],
    ["BetterTTV", bttvChannel()],
    ["FrankerFaceZ", ffzChannel()],
    ["7TV", sevenTvGlobal()],
    ["BetterTTV", bttvGlobal()],
    ["FrankerFaceZ", ffzGlobal()],
    ["Twitch", usableUserEmotes()],
    ["Twitch", globalEmotes()],
  ]);
}

export const shownByProvider = <T extends { url: string }>(list: T[]): T[] =>
  list.filter((item) =>
    isShown(item.url, (provider) => providerSetting(provider, "emotes")),
  );
