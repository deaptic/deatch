import { createEffect, createRoot, createSignal, untrack } from "solid-js";
import { createStore } from "solid-js/store";
import { bttvGetBadges } from "../../platform/emotes/bttv.ts";
import type {
  BttvUserUpdated,
  ExternalBadge,
} from "../../shared/types/index.ts";
import { listenApp, unlistenAll } from "../../platform/listen.ts";
import { createBackoff } from "../../shared/backoff.ts";
import { betterTtvBadges } from "../preferences/index.ts";

const RETRY_MIN_MS = 30_000;
const RETRY_MAX_MS = 300_000;

const [bttv, setBttv] = createSignal<ReadonlyMap<string, ExternalBadge>>(
  new Map(),
);

const [bttvPro, setBttvPro] = createStore<Record<string, string | undefined>>(
  {},
);

const PRO_TITLE = "BetterTTV Pro";

export const externalBadges = (userId: string): ExternalBadge[] => {
  if (!betterTtvBadges()) return [];
  const badge = bttv().get(userId);
  const pro = bttvPro[userId];
  return [
    ...(badge ? [badge] : []),
    ...(pro ? [{ userId, title: PRO_TITLE, url: pro }] : []),
  ];
};

function rememberPro({ userId, badgeUrl }: BttvUserUpdated): void {
  setBttvPro(userId, badgeUrl ?? undefined);
}

export function start(): () => void {
  const retry = createBackoff(RETRY_MIN_MS, RETRY_MAX_MS);
  let stopped = false;

  function load() {
    if (stopped || !betterTtvBadges()) return;
    bttvGetBadges().then(
      (badges) => {
        retry.succeeded();
        setBttv(new Map(badges.map((b) => [b.userId, b])));
      },
      () => {
        if (!stopped) retry.schedule(load);
      },
    );
  }

  const dispose = createRoot((dispose) => {
    createEffect(() => {
      if (!betterTtvBadges()) return retry.reset();
      if (untrack(bttv).size === 0) load();
    });
    return dispose;
  });

  const unlisten = unlistenAll([listenApp("bttvUserUpdated", rememberPro)]);

  return () => {
    stopped = true;
    dispose();
    retry.reset();
    unlisten();
  };
}
