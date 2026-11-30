import {
  isUserEmotesKey,
  STORAGE_KEYS,
  type StorageKey,
  userEmotesKey,
} from "../../platform/storageKeys.ts";
import { emotesIn, type EmoteUse, withUse } from "./emoteUsage.ts";
import {
  bttvGetChannelEmotes,
  bttvGetGlobalEmotes,
} from "../../platform/emotes/bttv.ts";
import {
  ffzGetChannelEmotes,
  ffzGetGlobalEmotes,
} from "../../platform/emotes/ffz.ts";
import { seventvGetGlobalEmotes } from "../../platform/emotes/seventv.ts";
import {
  getFollowerEmotes,
  getGlobalEmotes,
  getUserEmotes,
} from "../../platform/twitch/chat.ts";
import { createEffect, createRoot, createSignal } from "solid-js";
import {
  bttvChannel,
  bttvGlobal,
  ffzChannel,
  favorites,
  ffzGlobal,
  type FavoriteEmote,
  setBttvChannel,
  setBttvGlobal,
  setFavorites,
  emoteUses,
  setEmoteUses,
  setFfzChannel,
  setFollowerEmotes,
  setFfzGlobal,
  setGlobalEmotes,
  setSevenTvGlobal,
  setThirdPartyEmoteMap,
  setUserEmotes,
  sevenTvChannel,
  sevenTvGlobal,
  shownEmotes,
  typeableEmotes,
} from "./store.ts";
import { user } from "../users/index.ts";
import {
  type ChannelRef,
  channelResource,
} from "../../shared/channelResource.ts";
import { selectedChannel } from "../navigation/index.ts";
import type { Emote, EmoteEntry, UserEmote } from "../../shared/types/index.ts";
import { createBackoff } from "../../shared/backoff.ts";
import { loadCache, saveCache } from "../../platform/cache.ts";
import { type EmoteMap, emoteMap } from "./emoteMap.ts";
import * as sevenTv from "./sevenTv.ts";
import { dedupeById } from "./emoteSections.ts";
import * as storage from "../../platform/storage.ts";
import * as bttvChange from "./bttvChange.ts";
import type { BttvEmotesChanged } from "../../shared/types/index.ts";
import { providerSetting } from "../preferences/index.ts";
import { appendItem, feedEvent } from "../feed/index.ts";
import { BTTV_UPDATE } from "../../shared/moderateActions.ts";

const USER_EMOTES_TTL = 6 * 60 * 60 * 1000;
const GLOBAL_EMOTES_TTL = 24 * 60 * 60 * 1000;
const GLOBALS_RETRY_MIN_MS = 30_000;
const GLOBALS_RETRY_MAX_MS = 300_000;

const isSelected = (id: string) => selectedChannel()?.id === id;

const bttv = channelResource(
  (c) => bttvGetChannelEmotes({ broadcasterId: c.id }),
  isSelected,
);
const ffz = channelResource(
  (c) => ffzGetChannelEmotes({ broadcasterLogin: c.login }),
  isSelected,
);
const follower = channelResource(
  (c) => getFollowerEmotes({ broadcasterId: c.id }),
  isSelected,
);

let userEmotesLoadStarted = false;
let globalLoadStarted = false;
const globalRetry = createBackoff(GLOBALS_RETRY_MIN_MS, GLOBALS_RETRY_MAX_MS);

export async function ensureUserLoaded(): Promise<void> {
  if (userEmotesLoadStarted) return;
  const u = user();
  if (!u) return;
  userEmotesLoadStarted = true;

  const key = userEmotesKey(u.id);
  storage.removeWhere((k) => isUserEmotesKey(k) && k !== key);
  const cached = loadCache<UserEmote[]>(key, USER_EMOTES_TTL);
  if (cached) {
    setUserEmotes(dedupeById(cached));
    return;
  }

  try {
    const all = await getUserEmotes();
    if (user()?.id !== u.id) return;
    setUserEmotes(dedupeById(all));
    saveCache(key, all);
  } catch {
    userEmotesLoadStarted = false;
  }
}

export function resetUser() {
  setUserEmotes([]);
  userEmotesLoadStarted = false;
  globalLoadStarted = false;
  globalRetry.reset();
}

export function ensureGlobalLoaded(): void {
  if (globalLoadStarted || !user()) return;
  globalLoadStarted = true;
  loadGlobal().then(
    () => globalRetry.succeeded(),
    () => {
      globalLoadStarted = false;
      globalRetry.schedule(ensureGlobalLoaded);
    },
  );
}

async function loadGlobal(): Promise<void> {
  const cached = loadCache<Emote[]>(
    STORAGE_KEYS.globalEmotes,
    GLOBAL_EMOTES_TTL,
  );
  if (cached) {
    setGlobalEmotes(cached);
    fetchGlobal().catch(() => {});
    return;
  }
  await fetchGlobal();
}

async function fetchGlobal(): Promise<void> {
  const fetched = await getGlobalEmotes();
  saveCache(STORAGE_KEYS.globalEmotes, fetched);
  setGlobalEmotes(fetched);
}

export function start(): () => void {
  setFavorites(loadSaved(STORAGE_KEYS.emoteFavorites));
  setEmoteUses(loadUses());
  const stops = [
    keepLoading(seventvGetGlobalEmotes, setSevenTvGlobal),
    keepLoading(bttvGetGlobalEmotes, setBttvGlobal),
    keepLoading(ffzGetGlobalEmotes, setFfzGlobal),
    createRoot((dispose) => {
      createEffect(() =>
        setThirdPartyEmoteMap(
          emoteMap([
            sevenTvGlobal(),
            bttvGlobal(),
            ffzGlobal(),
            sevenTvChannel(),
            bttvChannel(),
            ffzChannel(),
          ]),
        ),
      );
      return dispose;
    }),
  ];
  return () => {
    for (const stop of stops) stop();
  };
}

function keepLoading(
  load: () => Promise<EmoteEntry[]>,
  set: (emotes: EmoteEntry[]) => void,
): () => void {
  const retry = createBackoff(GLOBALS_RETRY_MIN_MS, GLOBALS_RETRY_MAX_MS);
  let stopped = false;
  function attempt() {
    load().then(set, () => {
      if (!stopped) retry.schedule(attempt);
    });
  }
  attempt();
  return () => {
    stopped = true;
    retry.reset();
  };
}

export function loadChannel(channel: ChannelRef) {
  follower.show(channel, setFollowerEmotes);
  bttv.show(channel, setBttvChannel);
  ffz.show(channel, setFfzChannel);
}

export async function emoteMapFor(channel: ChannelRef): Promise<EmoteMap> {
  const none = () => [];
  const [bttvEmotes, ffzEmotes] = await Promise.all([
    bttv.get(channel).catch(none),
    ffz.get(channel).catch(none),
  ]);
  return emoteMap([
    sevenTvGlobal(),
    bttvGlobal(),
    ffzGlobal(),
    shownEmotes("sevenTv", sevenTv.emotesOf(channel.id)),
    shownEmotes("betterTtv", bttvEmotes),
    shownEmotes("frankerFaceZ", ffzEmotes),
  ]);
}

export function forgetChannel(channelId: string) {
  follower.forget(channelId);
  bttv.forget(channelId);
  ffz.forget(channelId);
}

export function resetChannels() {
  follower.clear();
  bttv.clear();
  ffz.clear();
}

function loadSaved(key: StorageKey): FavoriteEmote[] {
  const stored = storage.read(key);
  return Array.isArray(stored) ? stored.filter(isFavorite) : [];
}

function isFavorite(value: unknown): value is FavoriteEmote {
  if (typeof value !== "object" || value === null) return false;
  const f = value as Record<string, unknown>;
  return (
    typeof f.value === "string" &&
    typeof f.url === "string" &&
    typeof f.label === "string"
  );
}

function loadUses(): EmoteUse[] {
  const stored = storage.read(STORAGE_KEYS.emoteUsage);
  return Array.isArray(stored) ? stored.filter(isUse) : [];
}

function isUse(value: unknown): value is EmoteUse {
  if (!isFavorite(value)) return false;
  const u = value as Record<string, unknown>;
  return typeof u.count === "number" && typeof u.lastUsed === "number";
}

export function recordUse(emote: FavoriteEmote) {
  saveUses(withUse(emoteUses(), emote, Date.now()));
}

export function recordSent(text: string) {
  const used = emotesIn(text, typeableEmotes());
  if (!used.length) return;
  const now = Date.now();
  saveUses(
    used.reduce((list, emote) => withUse(list, emote, now), emoteUses()),
  );
}

function saveUses(next: EmoteUse[]) {
  setEmoteUses(next);
  storage.write(STORAGE_KEYS.emoteUsage, next);
}

export function toggleFavorite(emote: FavoriteEmote) {
  const list = favorites();
  const next = list.some((e) => e.value === emote.value)
    ? list.filter((e) => e.value !== emote.value)
    : [...list, emote];
  setFavorites(next);
  storage.write(STORAGE_KEYS.emoteFavorites, next);
}

const [bttvChanges, setBttvChanges] = createSignal(0);

export { bttvChanges };

export function applyBttvChange({
  broadcasterId,
  change,
}: BttvEmotesChanged): void {
  bttv.update(broadcasterId, (emotes) => {
    const line =
      providerSetting("betterTtv", "emotes") &&
      bttvChange.describe(emotes, change);
    if (line) {
      appendItem(broadcasterId, feedEvent(BTTV_UPDATE, line, Date.now()));
    }
    return bttvChange.apply(emotes, change);
  });
  showBttv();
}

export function refreshBttv(): void {
  bttv.clear();
  showBttv();
}

function showBttv(): void {
  setBttvChanges((n) => n + 1);
  const channel = selectedChannel();
  if (channel) bttv.show(channel, setBttvChannel);
}
