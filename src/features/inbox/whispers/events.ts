import { createEffect, createRoot, on } from "solid-js";
import {
  listenEventSub,
  serverTime,
  unlistenAll,
} from "../../../platform/listen.ts";
import type { RawWhisper } from "../../../platform/twitch/eventsubPayloads.ts";
import { flashTaskbar } from "../../../platform/notifications.ts";
import { playNotificationSound } from "../../../platform/notifications.ts";
import { user } from "../../users/index.ts";
import { activeView } from "../../navigation/index.ts";
import {
  notificationsWhisperSound,
  streamerMode,
} from "../../preferences/index.ts";
import { whisperFrom } from "./model.ts";
import * as whispers from "./store.ts";
import { tab } from "../tab.ts";

function viewing(peerId: string): boolean {
  return (
    activeView() === "inbox" &&
    tab() === "whispers" &&
    whispers.openPeer()?.id === peerId
  );
}

function arrive(raw: RawWhisper, timestamp: number): void {
  const seen = viewing(raw.from_user_id);
  const whisper = whisperFrom(raw, timestamp, !seen);
  whispers.receive(whisper);
  if ((seen && document.hasFocus()) || streamerMode()) return;
  if (notificationsWhisperSound()) playNotificationSound();
  flashTaskbar().catch(() => {});
}

export function start(): () => void {
  const stopAccount = createRoot((dispose) => {
    createEffect(
      on(
        () => user()?.id,
        (id) => {
          whispers.clear();
          if (id) whispers.load();
        },
      ),
    );
    return dispose;
  });
  const stop = unlistenAll([
    listenEventSub<RawWhisper>("user.whisper.message", (e) =>
      arrive(e.event, serverTime(e)),
    ),
  ]);
  return () => {
    stop();
    stopAccount();
  };
}
