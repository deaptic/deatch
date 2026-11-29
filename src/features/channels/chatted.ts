import {
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  on,
} from "solid-js";
import { feedlogChattedChannels } from "../../platform/feedLog.ts";
import { onWindowFocusChanged } from "../../platform/window.ts";
import { startOfDay, weekStart } from "../../shared/time.ts";
import * as clock from "../../shared/clock.ts";
import { user } from "../users/index.ts";

const [messages, setMessages] = createSignal<Record<string, number>>({});
const [loaded, setLoaded] = createSignal(false);

export const messagesThisWeek = messages;
export const chattedThisWeek = () => Object.keys(messages());
export const messagesLoaded = loaded;

function refresh() {
  if (!user()) {
    setLoaded(false);
    return setMessages({});
  }
  feedlogChattedChannels({ since: weekStart(clock.now()) })
    .then((rows) => {
      setMessages(
        Object.fromEntries(rows.map((r) => [r.broadcasterId, r.messages])),
      );
      setLoaded(true);
    })
    .catch(() => {});
}

export function start(): () => void {
  const stopFocus = onWindowFocusChanged((focused) => {
    if (focused) refresh();
  });
  const dispose = createRoot((dispose) => {
    const today = createMemo(() => startOfDay(clock.now()));
    createEffect(on([() => user()?.id, today], refresh));
    return dispose;
  });
  return () => {
    dispose();
    stopFocus.then((stop) => stop()).catch(() => {});
  };
}
