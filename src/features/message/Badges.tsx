import { children, For, type JSX, Show } from "solid-js";
import { Sprout } from "lucide-solid";
import { badgeCategoryFor } from "../../shared/badges.ts";
import { t } from "../../shared/i18n/index.ts";
import Text from "../../kit/Text.tsx";
import { feedBadges, feedShowBadges } from "../preferences/index.ts";
import type { BadgeMap } from "../feed/index.ts";
import { externalBadges, ffzRoomBadge } from "../badges/index.ts";

type Badge = { set_id: string; id: string; info?: string };

type Item = { url: string; title: string; info?: string };

export type BadgePlacement = "before" | "after" | "alone";

const PLACEMENTS: Record<BadgePlacement, string> = {
  before: "mr-1.5",
  after: "ml-1.5",
  alone: "",
};

type Props = {
  badges: Badge[];
  channelBadges: BadgeMap;
  userId?: string;
  channelId?: string;
  placement?: BadgePlacement;
  newAccount?: string;
  children?: JSX.Element;
};

function Tile(props: { tip: string; label?: string; children: JSX.Element }) {
  return (
    <span
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      data-tip={props.tip}
      class="size-feed-badge grid place-items-center rounded-xs bg-raised"
    >
      {props.children}
    </span>
  );
}

export default function Badges(props: Props) {
  const lead = children(() => props.children);
  const twitchItems = (): Item[] =>
    props.badges.flatMap((b) => {
      if (feedBadges()[badgeCategoryFor(b.set_id)].show === false) return [];
      const badge = props.channelBadges[`${b.set_id}/${b.id}`];
      if (!badge) return [];
      const ffz = props.channelId
        ? ffzRoomBadge(props.channelId, b.set_id)
        : undefined;
      return [{ ...badge, url: ffz ?? badge.url, info: b.info }];
    });
  const externalItems = (): Item[] =>
    props.userId
      ? externalBadges(props.userId).map(({ url, title }) => ({ url, title }))
      : [];
  const items = () =>
    feedShowBadges() ? [...twitchItems(), ...externalItems()] : [];

  return (
    <Show when={lead() || props.newAccount || items().length > 0}>
      <span
        class={`gap-feed-badge-gap align-(--spacing-feed-badge-drop) inline-flex items-center ${
          PLACEMENTS[props.placement ?? "before"]
        }`}
      >
        {lead()}
        <Show when={props.newAccount}>
          {(tip) => (
            <Tile tip={tip()} label={t("FEED_NEW_ACCOUNT_LABEL")}>
              <Text tone="positive" class="size-3/4 grid">
                <Sprout class="size-full" />
              </Text>
            </Tile>
          )}
        </Show>
        <For each={items()}>
          {(b) => (
            <Tile tip={`${b.title}${b.info ? ` (${b.info})` : ""}`}>
              <img src={b.url} alt={b.title} class="size-3/4 object-contain" />
            </Tile>
          )}
        </For>
      </span>
    </Show>
  );
}
