import { For, Show } from "solid-js";
import type { User } from "../../shared/types/index.ts";
import {
  liveInOrder,
  liveStreams,
  LiveOrderSwitch,
  resolveUser,
} from "../channels/index.ts";
import { filters } from "./store.ts";
import { exploreLanguage } from "../preferences/index.ts";
import { matchingStreams } from "./model.ts";
import ChannelTile from "./ChannelTile.tsx";
import { moveGridFocus } from "../../kit/gridKeys.ts";
import { t } from "../../shared/i18n/index.ts";
import SectionTitle from "../../kit/SectionTitle.tsx";
import Text from "../../kit/Text.tsx";

type Props = {
  onSelect: (channel: User) => void;
};

export default function FollowingLive(props: Props) {
  const streams = () =>
    liveInOrder(
      matchingStreams(liveStreams(), exploreLanguage(), filters.category),
      "explore",
    );

  return (
    <section>
      <div class="mb-3 flex items-center justify-between gap-3">
        <SectionTitle count={streams().length}>
          {t("EXPLORE_FOLLOWING_TITLE")}
        </SectionTitle>
        <LiveOrderSwitch place="explore" />
      </div>
      <Show
        when={streams().length}
        fallback={
          <Text as="p" size="md" tone="soft">
            {liveStreams().length
              ? t("EXPLORE_NO_MATCHES_EMPTY")
              : t("EXPLORE_NONE_LIVE_EMPTY")}
          </Text>
        }
      >
        <div onKeyDown={moveGridFocus} class="-mx-2 grid grid-avatars">
          <For each={streams()}>
            {(stream) => (
              <ChannelTile
                channel={resolveUser(stream.user)}
                live
                detail={stream.game.name}
                tip={stream.title}
                onSelect={props.onSelect}
              />
            )}
          </For>
        </div>
      </Show>
    </section>
  );
}
