import { createEffect, createRoot } from "solid-js";
import {
  type IconPixels,
  setTrayIcon,
  trayBaseIcon,
  updateTray,
} from "../platform/tray.ts";
import { listenApp, unlistenAll } from "../platform/listen.ts";
import { showWindow } from "../platform/window.ts";
import { exit } from "../features/exit/index.ts";
import { updates } from "../features/updater/index.ts";
import { openSettings, settingsSection } from "../features/navigation/index.ts";
import {
  setStreamerMode,
  streamerMode,
} from "../features/preferences/index.ts";
import { t } from "../shared/i18n/index.ts";
import * as inbox from "../features/inbox/index.ts";
import { appearance } from "../features/appearance/index.ts";
import { trayIconPng } from "./trayIcon.ts";
import { about } from "../features/about/index.ts";
import type { TrayChoice } from "../shared/types/index.ts";

const open = () => showWindow().catch(() => {});

const CHOICES: Record<TrayChoice, () => void> = {
  streamerMode: () => setStreamerMode(!streamerMode()),
  settings: () => {
    void open();
    openSettings(settingsSection());
  },
  checkUpdates: () => {
    void open();
    openSettings("system");
    void updates.check();
  },
  quit: () => void exit.quit().catch(() => {}),
};

const tooltip = (name: string, unread: number) =>
  unread > 0
    ? t("WINDOW_TRAY_UNREAD_LABEL", { app: name, count: unread })
    : name;

export function start(): () => void {
  let base: Promise<IconPixels | null> | null = null;
  let shownIcon = "";

  let built: Promise<void> = Promise.resolve();

  const syncIcon = async (unread: number, fill: string, tip: string) => {
    const key = `${unread}/${fill}/${tip}`;
    shownIcon = key;
    base ??= trayBaseIcon().catch(() => null);
    const pixels = await base;
    const png = unread > 0 && pixels ? await trayIconPng(pixels, fill) : null;
    if (shownIcon === key) await setTrayIcon(png, tip);
  };

  const dispose = createRoot((dispose) => {
    createEffect(() => {
      const name = about.name();
      if (!name) return;
      built = updateTray({
        open: name,
        streamerMode: t("WINDOW_TRAY_STREAMER_MODE_LABEL"),
        streamerModeOn: streamerMode(),
        settings: t("WINDOW_TRAY_SETTINGS_LABEL"),
        checkUpdates: t("WINDOW_TRAY_CHECK_UPDATES_LABEL"),
        quit: t("WINDOW_TRAY_QUIT_LABEL", { app: name }),
      }).catch(() => {});
    });
    createEffect(() => {
      const name = about.name();
      const unread = inbox.unreadCount();
      const fill = appearance.token("color-negative");
      if (!name) return;
      const tip = tooltip(name, unread);
      void built.then(() => syncIcon(unread, fill, tip)).catch(() => {});
    });
    return dispose;
  });
  const stopListening = unlistenAll([
    listenApp("trayAction", (choice) => CHOICES[choice]()),
  ]);

  return () => {
    dispose();
    stopListening();
  };
}
