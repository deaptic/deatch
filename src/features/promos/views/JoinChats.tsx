import { For, Show } from "solid-js";
import { t } from "../../../shared/i18n/index.ts";
import { setSystemJoinFollowedChats } from "../../preferences/index.ts";
import { followedLive } from "../../channels/index.ts";
import PromoCard from "../../../kit/PromoCard.tsx";
import Avatar from "../../../kit/Avatar.tsx";
import Dot from "../../../kit/Dot.tsx";
import type { PromoViewProps } from "../types.ts";

const PREVIEW = 5;

export default function JoinChats(props: PromoViewProps) {
  const preview = () => (followedLive() ?? []).slice(0, PREVIEW);
  return (
    <PromoCard
      title={t("HOME_JOIN_CHATS_TITLE")}
      description={t("HOME_JOIN_CHATS_DESCRIPTION")}
      action={{
        label: t("HOME_JOIN_CHATS_ACCEPT_LABEL"),
        onClick: () => setSystemJoinFollowedChats(true),
      }}
      dismiss={{
        label: t("HOME_JOIN_CHATS_DISMISS_LABEL"),
        onClick: props.dismiss,
      }}
      aside={
        <Show when={preview().length > 0}>
          <div class="flex gap-3">
            <For each={preview()}>
              {(channel) => (
                <span class="relative flex">
                  <Avatar
                    src={channel.profileImageUrl}
                    alt={channel.displayName}
                    size="md"
                  />
                  <span class="absolute -top-0.5 -right-0.5 flex">
                    <Dot tone="negative" size="md" />
                  </span>
                </span>
              )}
            </For>
          </div>
        </Show>
      }
    />
  );
}
