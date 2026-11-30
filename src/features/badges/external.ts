import { createEffect, createRoot, createSignal, untrack } from "solid-js";
import { bttvGetBadges } from "../../platform/emotes/bttv.ts";
import type { ExternalBadge } from "../../shared/types/index.ts";
import { createBackoff } from "../../shared/backoff.ts";
import { bttvUser, sevenTvBadge } from "../cosmetics/index.ts";
import { providerSetting } from "../preferences/index.ts";

const RETRY_MIN_MS = 30_000;
const RETRY_MAX_MS = 300_000;
const PRO_TITLE = "BetterTTV Pro";

const [listed, setListed] = createSignal<ReadonlyMap<string, ExternalBadge>>(
  new Map(),
);

export const listedBadge = (userId: string): ExternalBadge | undefined =>
  listed().get(userId);

export function addListedBadges(badges: readonly ExternalBadge[]): void {
  setListed(
    (all) => new Map([...all, ...badges.map((b) => [b.userId, b] as const)]),
  );
}

const bttvBadges = (userId: string): ExternalBadge[] => {
  if (!providerSetting("betterTtv", "badges")) return [];
  const badge = listedBadge(userId);
  const pro = bttvUser(userId)?.badgeUrl;
  return [
    ...(badge ? [badge] : []),
    ...(pro ? [{ userId, title: PRO_TITLE, url: pro }] : []),
  ];
};

const sevenTvBadges = (userId: string): ExternalBadge[] => {
  if (!providerSetting("sevenTv", "badges")) return [];
  const badge = sevenTvBadge(userId);
  return badge ? [{ userId, ...badge }] : [];
};

export const externalBadges = (userId: string): ExternalBadge[] => [
  ...bttvBadges(userId),
  ...sevenTvBadges(userId),
];

export function start(): () => void {
  const retry = createBackoff(RETRY_MIN_MS, RETRY_MAX_MS);
  let stopped = false;

  function load() {
    if (stopped || !providerSetting("betterTtv", "badges")) return;
    bttvGetBadges().then(
      (badges) => {
        retry.succeeded();
        addListedBadges(badges);
      },
      () => {
        if (!stopped) retry.schedule(load);
      },
    );
  }

  const dispose = createRoot((dispose) => {
    createEffect(() => {
      if (!providerSetting("betterTtv", "badges")) return retry.reset();
      if (untrack(listed).size === 0) load();
    });
    return dispose;
  });

  return () => {
    stopped = true;
    dispose();
    retry.reset();
  };
}
