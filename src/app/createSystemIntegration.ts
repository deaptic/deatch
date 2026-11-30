import { createEffect, createSignal, onCleanup } from "solid-js";
import { createDebounced } from "../shared/solid/createDebounced.ts";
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
import { selectedCategory } from "../features/explore/index.ts";
import { focusedChannel, focusedView } from "../features/navigation/index.ts";

const AWAY_AFTER_MS = 2 * 60 * 1000;

function createAway() {
  const isHidden = () => document.visibilityState === "hidden";
  const [hidden, setHidden] = createSignal(isHidden());
  const update = () => setHidden(isHidden());
  document.addEventListener("visibilitychange", update);
  onCleanup(() => document.removeEventListener("visibilitychange", update));
  return createDebounced(hidden, AWAY_AFTER_MS, {
    immediate: (next) => !next,
  });
}

export function createSystemIntegration(): void {
  const away = createAway();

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
      away: away(),
      authenticated: u !== null,
      channel: focusedChannel(),
      exploreOpen: focusedView() === "explore",
      exploreCategory: selectedCategory()?.name ?? null,
      liveStreams: liveStreams(),
    });
  });
}
