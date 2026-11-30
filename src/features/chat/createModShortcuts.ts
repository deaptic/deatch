import {
  type Accessor,
  createEffect,
  createSignal,
  on,
  onCleanup,
  onMount,
} from "solid-js";
import * as shortcuts from "../../shared/keyboard/shortcuts.ts";
import { deleteChatMessages } from "../../platform/twitch/moderation.ts";
import {
  type FeedApi,
  type FeedMessage,
  noticeOnFailure,
} from "../feed/index.ts";
import type { QuickTimeout } from "../preferences/index.ts";
import { showsControls } from "../permissions/index.ts";
import {
  moderationKeyboard,
  moderationQuickTimeout,
} from "../preferences/index.ts";
import { bans } from "../user-card/index.ts";
import { user } from "../users/index.ts";
import { usage } from "../usage/index.ts";

const ARMED_MS = 5_000;
const BAN_CONFIRM_MS = 2_000;
const ARMED = "modArmed";

type Deps = {
  broadcasterId: () => string;
  feed: () => FeedApi | null;
};

export type ModShortcuts = {
  armed: Accessor<FeedMessage | null>;
  confirmingBan: Accessor<boolean>;
  canModerate: (m: FeedMessage) => boolean;
  keyboardOn: () => boolean;
};

export function createModShortcuts(deps: Deps): ModShortcuts {
  const [armed, setArmed] = createSignal<FeedMessage | null>(null);
  let disarmTimer: ReturnType<typeof setTimeout> | undefined;
  const [confirmingBan, setConfirmingBan] = createSignal(false);
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;

  const target = (m: FeedMessage) => ({
    broadcasterId: deps.broadcasterId(),
    userId: m.chatter_user_id,
  });

  const canModerate = (m: FeedMessage) =>
    showsControls(deps.broadcasterId(), "moderate") &&
    m.chatter_user_id !== user()?.id &&
    m.chatter_user_id !== deps.broadcasterId();

  const failed = () => noticeOnFailure(deps.broadcasterId());

  function stopConfirming() {
    clearTimeout(confirmTimer);
    setConfirmingBan(false);
  }

  function disarm() {
    clearTimeout(disarmTimer);
    stopConfirming();
    setArmed(null);
  }

  function arm() {
    const m = deps.feed()?.getSelectedMessage();
    if (!m || !canModerate(m) || !moderationKeyboard()) return shortcuts.PASS;
    clearTimeout(disarmTimer);
    stopConfirming();
    setArmed(m);
    disarmTimer = setTimeout(disarm, ARMED_MS);
  }

  const whenArmed = (fn: (m: FeedMessage) => void) => () => {
    const m = armed();
    if (!m) return shortcuts.PASS;
    fn(m);
  };

  const once = (fn: (m: FeedMessage) => void) =>
    whenArmed((m) => {
      disarm();
      fn(m);
    });

  function remove(m: FeedMessage, choice: QuickTimeout | "ban") {
    bans.apply(target(m), choice).catch(failed());
  }

  const ban = whenArmed((m) => {
    if (shortcuts.isKeyRepeat()) return;
    if (confirmingBan()) {
      disarm();
      remove(m, "ban");
      return;
    }
    setConfirmingBan(true);
    clearTimeout(confirmTimer);
    confirmTimer = setTimeout(stopConfirming, BAN_CONFIRM_MS);
  });

  createEffect(
    on(
      () => deps.feed()?.getSelectedMessage()?.message_id,
      (id) => {
        if (armed() && armed()?.message_id !== id) disarm();
      },
    ),
  );
  createEffect(() => shortcuts.setContext(ARMED, armed() !== null));
  onCleanup(() => {
    clearTimeout(disarmTimer);
    clearTimeout(confirmTimer);
    shortcuts.setContext(ARMED, false);
  });

  onMount(() => {
    const stops = [
      shortcuts.register("mod::arm", arm, "feedSelected"),
      shortcuts.registerLocal("escape", disarm, ARMED),
      shortcuts.register(
        "mod::delete",
        once((m) =>
          deleteChatMessages({
            broadcasterId: deps.broadcasterId(),
            messageId: m.message_id,
          })
            .then(() => usage.mark("moderation.actions"))
            .catch(failed()),
        ),
        ARMED,
      ),
      shortcuts.register(
        "mod::purge",
        once((m) => void bans.apply(target(m), "1s").catch(failed())),
        ARMED,
      ),
      shortcuts.register(
        "mod::timeout",
        once((m) => remove(m, moderationQuickTimeout())),
        ARMED,
      ),
      shortcuts.register("mod::ban", ban, ARMED),
    ];
    onCleanup(() => {
      for (const stop of stops) stop();
    });
  });

  return {
    armed,
    confirmingBan,
    canModerate,
    keyboardOn: moderationKeyboard,
  };
}
