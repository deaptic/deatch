import { createEffect, createRoot, on } from "solid-js";
import {
  bttvBroadcastMe,
  bttvJoinChannel,
  bttvLeaveChannel,
} from "../../platform/emotes/bttvEvents.ts";
import { listenApp, unlistenAll } from "../../platform/listen.ts";
import { providerSetting } from "../preferences/index.ts";
import { user } from "../users/index.ts";

const joined = new Set<string>();

function announce(broadcasterId: string): void {
  const me = user();
  if (!me || !providerSetting("betterTtv", "personalEmotes")) return;
  bttvBroadcastMe({ broadcasterId, userId: me.id }).catch(() => {});
}

function announceAll(): void {
  for (const id of joined) announce(id);
}

export function join(broadcasterId: string): void {
  joined.add(broadcasterId);
  bttvJoinChannel({ broadcasterId }).catch(() => {});
  announce(broadcasterId);
}

export function leave(broadcasterId: string): void {
  joined.delete(broadcasterId);
  bttvLeaveChannel({ broadcasterId }).catch(() => {});
}

export function start(): () => void {
  const unlisten = unlistenAll([listenApp("bttvReconnected", announceAll)]);
  const dispose = createRoot((dispose) => {
    createEffect(
      on(
        () =>
          [providerSetting("betterTtv", "personalEmotes"), user()?.id] as const,
        announceAll,
        { defer: true },
      ),
    );
    return dispose;
  });
  return () => {
    unlisten();
    dispose();
    joined.clear();
  };
}
