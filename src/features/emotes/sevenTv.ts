import { createSignal } from "solid-js";
import { seventvGetChannelEmotes } from "../../platform/emotes/seventv.ts";
import {
  seventvJoin,
  seventvLeave,
} from "../../platform/emotes/seventvEvents.ts";
import * as emoteSetUpdate from "./setUpdate.ts";
import * as personal from "./sevenTvPersonal.ts";
import { setSevenTvChannel } from "./store.ts";
import { appendItem, feedEvent } from "../feed/index.ts";
import { SEVENTV_UPDATE } from "../../shared/moderateActions.ts";
import { t } from "../../shared/i18n/index.ts";
import { providerSetting } from "../preferences/index.ts";
import type {
  ChannelResult,
  EmoteEntry,
  EmoteSetSwitched,
  EmoteSetUpdated,
  SevenTvTopic,
} from "../../shared/types/index.ts";

type Entry = {
  broadcasterId: string;
  setId: string | null;
  userId: string | null;
  emotes: EmoteEntry[];
};

const requests = new Map<string, symbol>();
const retries = new Map<string, ReturnType<typeof setTimeout>>();
const RETRY_MS = 60_000;
const byBroadcaster = new Map<string, Entry>();
let activeBroadcasterId: string | null = null;
const [changes, setChanges] = createSignal(0);

export { changes };

function join(topic: SevenTvTopic): void {
  seventvJoin({ topic }).catch(() => {});
}

function leave(topic: SevenTvTopic): void {
  seventvLeave({ topic }).catch(() => {});
}

function joinSet(setId: string | null): void {
  if (setId && usingSet(setId).length === 1)
    join({ kind: "emoteSet", id: setId });
}

function leaveSet(setId: string | null): void {
  if (setId && usingSet(setId).length === 0) {
    leave({ kind: "emoteSet", id: setId });
  }
}

export async function subscribe(broadcasterId: string): Promise<void> {
  if (requests.has(broadcasterId)) return;
  const request = Symbol(broadcasterId);
  requests.set(broadcasterId, request);
  join({ kind: "channel", id: broadcasterId });
  const channel = await seventvGetChannelEmotes({ broadcasterId }).catch(
    () => undefined,
  );
  if (requests.get(broadcasterId) !== request) return;
  if (channel === undefined) {
    requests.delete(broadcasterId);
    retries.set(
      broadcasterId,
      setTimeout(() => {
        retries.delete(broadcasterId);
        void subscribe(broadcasterId);
      }, RETRY_MS),
    );
    return;
  }
  const entry: Entry = {
    broadcasterId,
    setId: channel.emoteSetId,
    userId: channel.userId,
    emotes: channel.emotes,
  };
  byBroadcaster.set(broadcasterId, entry);
  joinSet(entry.setId);
  if (entry.userId) join({ kind: "user", id: entry.userId });
  changed(entry);
}

export function unsubscribe(broadcasterId: string): void {
  requests.delete(broadcasterId);
  leave({ kind: "channel", id: broadcasterId });
  clearTimeout(retries.get(broadcasterId));
  retries.delete(broadcasterId);
  const entry = byBroadcaster.get(broadcasterId);
  if (!entry) return;
  byBroadcaster.delete(broadcasterId);
  setChanges((n) => n + 1);
  if (broadcasterId === activeBroadcasterId) setSevenTvChannel([]);
  leaveSet(entry.setId);
  if (entry.userId) leave({ kind: "user", id: entry.userId });
}

export function emotesOf(broadcasterId: string): EmoteEntry[] {
  return byBroadcaster.get(broadcasterId)?.emotes ?? [];
}

export function setActive(broadcasterId: string | null): void {
  activeBroadcasterId = broadcasterId;
  setSevenTvChannel(
    broadcasterId ? (byBroadcaster.get(broadcasterId)?.emotes ?? []) : [],
  );
}

export function applyUpdate(update: EmoteSetUpdated): void {
  const channels = usingSet(update.id);
  if (channels.length === 0) return personal.applyUpdate(update);
  for (const entry of channels) {
    entry.emotes = emoteSetUpdate.apply(entry.emotes, update);
    changed(entry);
    announce(
      entry.broadcasterId,
      emoteSetUpdate.describe(update),
      update.actor,
    );
  }
}

export function applySwitch(switched: EmoteSetSwitched): void {
  for (const entry of byBroadcaster.values()) {
    if (entry.userId !== switched.userId) continue;
    void reload(entry).then((moved) => {
      if (!moved || !switched.name) return;
      const line = t("FEED_EMOTE_SET_SWITCHED_LINE", { name: switched.name });
      announce(entry.broadcasterId, [line], switched.actor);
    });
  }
}

export function refresh(): void {
  for (const entry of byBroadcaster.values()) void reload(entry);
}

function reload(entry: Entry): Promise<boolean> {
  return seventvGetChannelEmotes({ broadcasterId: entry.broadcasterId })
    .then((channel) => {
      if (byBroadcaster.get(entry.broadcasterId) !== entry) return false;
      return replaceSet(entry, channel);
    })
    .catch(() => false);
}

function replaceSet(entry: Entry, channel: ChannelResult): boolean {
  const previous = entry.setId;
  entry.setId = channel.emoteSetId;
  entry.emotes = channel.emotes;
  const moved = previous !== entry.setId;
  if (moved) {
    leaveSet(previous);
    joinSet(entry.setId);
  }
  changed(entry);
  return moved;
}

function usingSet(setId: string): Entry[] {
  return [...byBroadcaster.values()].filter((e) => e.setId === setId);
}

function changed(entry: Entry): void {
  setChanges((n) => n + 1);
  if (entry.broadcasterId === activeBroadcasterId)
    setSevenTvChannel(entry.emotes);
}

function announce(
  broadcasterId: string,
  lines: string[],
  actor: string | null,
): void {
  if (!providerSetting("sevenTv", "emotes")) return;
  const name = actor ?? t("FEED_SEVENTV_SOMEONE_VALUE");
  const timestamp = Date.now();
  for (const line of lines) {
    appendItem(
      broadcasterId,
      feedEvent(SEVENTV_UPDATE, line, timestamp, { chatter_name: name }),
    );
  }
}
