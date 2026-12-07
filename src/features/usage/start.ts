import { createEffect, createRoot, on, untrack } from "solid-js";
import { usagePing } from "../../platform/remote.ts";
import * as storage from "../../platform/storage.ts";
import { STORAGE_KEYS } from "../../platform/storageKeys.ts";
import { DEVELOPER_ID } from "../../shared/remote.ts";
import type { Ping } from "../../shared/usage.ts";
import { ownLive } from "../channels/index.ts";
import { connected as linkConnected } from "../link/index.ts";
import { activeView } from "../navigation/index.ts";
import {
  appLanguage,
  preferencesFrom,
  pinnedChannels,
  prefs,
  savedWidgets,
  systemUsageStats,
} from "../preferences/index.ts";
import { loaded, remoteOff } from "../remote/index.ts";
import { user } from "../users/index.ts";
import {
  dayMetrics,
  type DayRecord,
  installMonths,
  nextToSend,
  twitchStatus,
  unsent,
} from "./days.ts";
import { changedSettings } from "./settings.ts";
import {
  change,
  closedCleanly,
  load,
  mark,
  markSent,
  milestonesSent,
  noteActive,
  noteRunning,
  today,
  unsentFirstUses,
} from "./store.ts";

const CHECK_MS = 60 * 60 * 1000;
const SETTINGS_EVERY_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const sendingAllowed = () =>
  loaded() && user() !== null && systemUsageStats() && !remoteOff("usageStats");

const keptPrivate = () => !systemUsageStats() || user()?.id === DEVELOPER_ID;

function settingsDue(day: string): boolean {
  const last = storage.readText(STORAGE_KEYS.usageSettingsOn);
  return (
    !last ||
    (Date.parse(day) - Date.parse(last)) / DAY_MS >= SETTINGS_EVERY_DAYS
  );
}

function pingFor(records: DayRecord[], record: DayRecord): Ping {
  const firstUsedAt = storage.readText(STORAGE_KEYS.firstUsedAt) ?? "";
  const settings = settingsDue(record.day)
    ? changedSettings(prefs, preferencesFrom({}))
    : {};
  return {
    ping: { day: record.day },
    client: {
      language: appLanguage(),
      twitch_status: twitchStatus(user()?.broadcasterType ?? "normal"),
      months_since_install: installMonths(firstUsedAt, Date.now()),
    },
    metrics: {
      ...dayMetrics(records, record),
      labeled_quantity: { "onboarding.first_use_day": unsentFirstUses() },
      labeled_string: { "settings.changed": settings },
    },
  };
}

function dropPastDays(): void {
  markSent(unsent(load(), today()).map((r) => r.day));
  milestonesSent(Object.keys(unsentFirstUses()));
}

export function start(): () => void {
  let sending = false;
  let crashChecked = false;

  function sendPastDays() {
    if (sending || !crashChecked) return;
    if (keptPrivate()) return dropPastDays();
    if (!sendingAllowed()) return;
    const records = load();
    const { skipped, next: record } = nextToSend(records, today());
    markSent(skipped);
    if (!record) return;
    const ping = pingFor(records, record);
    const firstUses =
      ping.metrics.labeled_quantity["onboarding.first_use_day"] ?? {};
    const settings = ping.metrics.labeled_string["settings.changed"] ?? {};
    sending = true;
    usagePing(ping)
      .then(() => {
        markSent([record.day]);
        milestonesSent(Object.keys(firstUses));
        if (Object.keys(settings).length > 0) {
          storage.writeText(STORAGE_KEYS.usageSettingsOn, record.day);
        }
        sending = false;
        sendPastDays();
      })
      .catch(() => (sending = false));
  }

  void noteRunning().finally(() => {
    crashChecked = true;
    sendPastDays();
  });
  const onInteract = () => noteActive();
  globalThis.addEventListener("pagehide", closedCleanly);
  globalThis.addEventListener("pointerdown", onInteract);
  globalThis.addEventListener("keydown", onInteract);

  const dispose = createRoot((dispose) => {
    createEffect(() => {
      sendingAllowed();
      untrack(sendPastDays);
    });
    createEffect(
      on(activeView, (view) => {
        if (view === "inbox") mark("inbox.opened");
        else if (view === "explore") mark("explore.opened");
        else if (view === "changelog") mark("whats_new.opened");
        else if (typeof view === "object") mark("channel.opened");
      }),
    );
    createEffect(
      on(
        () => user()?.id,
        (id) => {
          if (id) mark("app.started");
        },
      ),
    );
    createEffect(() => {
      if (linkConnected()) mark("link.connected");
    });
    createEffect(
      on(
        () => savedWidgets().length,
        (count, previous) => {
          if (previous !== undefined && count > previous) mark("widget.saved");
        },
      ),
    );
    createEffect(() => {
      const pinned = pinnedChannels().length;
      untrack(() =>
        change(today(), (r) => ({ ...r, pinned: Math.max(r.pinned, pinned) })),
      );
    });
    createEffect(() => {
      if (ownLive())
        untrack(() => change(today(), (r) => ({ ...r, wentLive: true })));
    });
    return dispose;
  });
  const timer = setInterval(sendPastDays, CHECK_MS);
  return () => {
    clearInterval(timer);
    globalThis.removeEventListener("pagehide", closedCleanly);
    globalThis.removeEventListener("pointerdown", onInteract);
    globalThis.removeEventListener("keydown", onInteract);
    dispose();
  };
}
