import { createEffect, createRoot, createSignal, untrack } from "solid-js";
import { bttvGetBadges } from "../../platform/emotes/bttv.ts";
import type { ExternalBadge } from "../../shared/types/index.ts";
import { createBackoff } from "../../shared/backoff.ts";
import { betterTtvBadges } from "../preferences/index.ts";

const RETRY_MIN_MS = 30_000;
const RETRY_MAX_MS = 300_000;

const [bttv, setBttv] = createSignal<ReadonlyMap<string, ExternalBadge>>(
  new Map(),
);

export const externalBadges = (userId: string): ExternalBadge[] => {
  const badge = betterTtvBadges() ? bttv().get(userId) : undefined;
  return badge ? [badge] : [];
};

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

  return () => {
    stopped = true;
    dispose();
    retry.reset();
  };
}
