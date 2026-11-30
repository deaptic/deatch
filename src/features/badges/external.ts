import { createSignal, untrack } from "solid-js";
import { createStore } from "solid-js/store";
import { bttvGetBadges } from "../../platform/emotes/bttv.ts";
import { ffzGetBadges, ffzGetRoomBadges } from "../../platform/emotes/ffz.ts";
import type { ExternalBadge, FfzRoomBadges } from "../../shared/types/index.ts";
import { bttvUser, sevenTvBadge } from "../cosmetics/index.ts";
import { providerSetting } from "../preferences/index.ts";
import { t } from "../../shared/i18n/index.ts";
import { DEVELOPER_ID } from "../../shared/remote.ts";
import deatchIcon from "../../../src-tauri/icons/128x128.png";
import { loadWhileOn } from "./loadWhileOn.ts";
import { ffzBadgesByUser } from "./ffzBadges.ts";

const PRO_TITLE = "BetterTTV Pro";

const [listed, setListed] = createSignal<ReadonlyMap<string, ExternalBadge>>(
  new Map(),
);
const [ffzListed, setFfzListed] = createSignal<
  ReadonlyMap<string, ExternalBadge[]>
>(new Map());
const [rooms, setRooms] = createStore<
  Record<string, FfzRoomBadges | undefined>
>({});
const roomsAsked = new Set<string>();

export const listedBadge = (userId: string): ExternalBadge | undefined =>
  listed().get(userId);

export function addListedBadges(badges: readonly ExternalBadge[]): void {
  setListed((all) => {
    const fresh = badges.filter((b) => all.get(b.userId)?.url !== b.url);
    if (fresh.length === 0) return all;
    return new Map([...all, ...fresh.map((b) => [b.userId, b] as const)]);
  });
}

export const ffzListedBadges = (userId: string): ExternalBadge[] =>
  ffzListed().get(userId) ?? [];

export function addFfzListedBadges(badges: readonly ExternalBadge[]): void {
  setFfzListed((all) => {
    const next = new Map(all);
    let changed = false;
    for (const badge of badges) {
      const own = next.get(badge.userId) ?? [];
      if (!own.some((b) => b.url === badge.url)) {
        next.set(badge.userId, [...own, badge]);
        changed = true;
      }
    }
    return changed ? next : all;
  });
}

export const ffzRoom = (channelId: string): FfzRoomBadges | undefined =>
  rooms[channelId];

export function rememberFfzRoom(channelId: string, room: FfzRoomBadges): void {
  setRooms(channelId, room);
}

export function loadFfzRoom(channelId: string): void {
  if (
    !providerSetting("frankerFaceZ", "roomBadges") ||
    roomsAsked.has(channelId)
  )
    return;
  roomsAsked.add(channelId);
  ffzGetRoomBadges({ broadcasterId: channelId }).then(
    (room) => setRooms(channelId, room),
    () => roomsAsked.delete(channelId),
  );
}

const ROOM_SETS: Record<string, keyof FfzRoomBadges> = {
  moderator: "moderator",
  vip: "vip",
};

export function ffzRoomBadge(
  channelId: string,
  setId: string,
): string | undefined {
  const kind = ROOM_SETS[setId];
  if (!kind || !providerSetting("frankerFaceZ", "roomBadges")) return undefined;
  return rooms[channelId]?.[kind] ?? undefined;
}

const bttvBadges = (userId: string): ExternalBadge[] => {
  if (!providerSetting("betterTtv", "badges")) return [];
  const badge = listedBadge(userId);
  const pro = bttvUser(userId)?.badgeUrl;
  return [
    ...(badge ? [badge] : []),
    ...(pro ? [{ userId, title: PRO_TITLE, url: pro }] : []),
  ];
};

const sevenTvBadges = (userId: string): ExternalBadge[] => {
  if (!providerSetting("sevenTv", "badges")) return [];
  const badge = sevenTvBadge(userId);
  return badge ? [{ userId, ...badge }] : [];
};

const ffzBadges = (userId: string): ExternalBadge[] =>
  providerSetting("frankerFaceZ", "badges") ? ffzListedBadges(userId) : [];

const deatchBadges = (userId: string): ExternalBadge[] =>
  userId === DEVELOPER_ID
    ? [{ userId, title: t("FEED_DEATCH_DEVELOPER_LABEL"), url: deatchIcon }]
    : [];

export const externalBadges = (userId: string): ExternalBadge[] => [
  ...deatchBadges(userId),
  ...sevenTvBadges(userId),
  ...bttvBadges(userId),
  ...ffzBadges(userId),
];

export function start(): () => void {
  const stops = [
    loadWhileOn(
      () => providerSetting("betterTtv", "badges"),
      () => untrack(listed).size > 0,
      () => bttvGetBadges().then(addListedBadges),
    ),
    loadWhileOn(
      () => providerSetting("frankerFaceZ", "badges"),
      () => untrack(ffzListed).size > 0,
      () =>
        ffzGetBadges().then((all) => addFfzListedBadges(ffzBadgesByUser(all))),
    ),
  ];
  return () => {
    for (const stop of stops) stop();
  };
}
