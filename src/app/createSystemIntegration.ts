import { createEffect } from "solid-js";
import { isAutostartEnabled, setAutostart } from "../platform/autostart.ts";
import { setAlwaysOnTop, setZoom } from "../platform/window.ts";
import {
  systemAlwaysOnTop,
  systemAutostart,
  systemDiscordRichPresence,
  appearanceAccent,
  appearanceUiDensity,
  appearanceZoom,
  feedFontSize,
  feedGroupSpacing,
} from "../features/preferences/index.ts";
import { resolvedTheme, appearance } from "../features/appearance/index.ts";
import * as discord from "./discord.ts";
import { user } from "../features/users/index.ts";
import { liveStreams } from "../features/channels/index.ts";
import { activeView, selectedChannel } from "../features/navigation/index.ts";

export function createSystemIntegration(): void {
  createEffect(() => {
    appearance.apply({
      theme: resolvedTheme(),
      accent: appearanceAccent(),
      density: appearanceUiDensity(),
    });
  });

  createEffect(() => {
    appearance.applyFeedSizing({
      fontSize: feedFontSize(),
      groupSpacing: feedGroupSpacing(),
    });
  });

  createEffect(() => {
    setZoom(appearanceZoom() / 100).catch(() => {});
  });

  createEffect(() => {
    setAlwaysOnTop(systemAlwaysOnTop()).catch(() => {});
  });

  if (import.meta.env.PROD) {
    createEffect(() => {
      const want = systemAutostart();
      const update = want
        ? setAutostart(true)
        : isAutostartEnabled().then((have) =>
            have ? setAutostart(false) : undefined,
          );
      update.catch(() => {});
    });
  }

  createEffect(() => {
    const u = user();
    discord.applyPresence({
      enabled: systemDiscordRichPresence(),
      authenticated: u !== null,
      userId: u?.id ?? null,
      channel: selectedChannel(),
      exploreOpen: activeView() === "explore",
      liveStreams: liveStreams(),
    });
  });
}
