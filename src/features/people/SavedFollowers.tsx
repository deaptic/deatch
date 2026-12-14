import { createEffect, createSignal, For, type JSX, on, Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import { savedFollowers } from "../../platform/twitch/followHistory.ts";
import { Time } from "../../shared/time.ts";
import type {
  FollowerFilter,
  SavedFollower,
  SavedFollowersPage,
} from "../../shared/types/index.ts";
import EmptyState from "../../kit/EmptyState.tsx";
import Loading from "../../kit/Loading.tsx";
import PersonRow from "./PersonRow.tsx";
import RowTime from "./RowTime.tsx";
import * as followerSave from "./followerSave.ts";
import FollowerFilterMenu from "./FollowerFilterMenu.tsx";
import TabLayout, { type TabProps } from "./TabLayout.tsx";

const LOAD_MORE_PX = 400;

type Props = TabProps & { footer?: JSX.Element };

const day = (at: number) => new Time(at, "d").toString();

function detail(f: SavedFollower): string | undefined {
  if (f.state.kind === "unfollowed") {
    return t("PEOPLE_UNFOLLOWED_BETWEEN_STATUS", {
      from: day(f.state.after),
      to: day(f.state.before),
    });
  }
  return f.firstFollowedAt < f.followedAt
    ? t("PEOPLE_FOLLOWED_AGAIN_STATUS", { first: day(f.firstFollowedAt) })
    : undefined;
}

export default function SavedFollowers(props: Props) {
  const [filter, setFilter] = createSignal<FollowerFilter>("following");
  const [page, setPage] = createSignal<SavedFollowersPage | null>(null);
  const [rows, setRows] = createSignal<SavedFollower[]>([]);
  let request = 0;
  let loading = false;

  function load(offset: number) {
    const id = ++request;
    loading = true;
    savedFollowers({ filter: filter(), query: props.query, offset })
      .then((next) => {
        if (id !== request) return;
        setPage(next);
        setRows((list) => [...(offset ? list : []), ...next.followers]);
        followerSave.note(next);
      })
      .catch(() => {
        if (id !== request || offset) return;
        setRows([]);
        setPage({
          followers: [],
          more: false,
          counts: { following: 0, unfollowed: 0 },
          savedAt: followerSave.savedAt() ?? null,
          changes: followerSave.changes(),
        });
      })
      .finally(() => {
        if (id === request) loading = false;
      });
  }

  createEffect(
    on([() => filter(), () => props.query, followerSave.version], () =>
      load(0),
    ),
  );

  createEffect(() => {
    const counts = page()?.counts;
    if (!counts) return;
    const count = {
      following: counts.following,
      unfollowed: counts.unfollowed,
      everyone: counts.following + counts.unfollowed,
    }[filter()];
    props.onCount(count, false);
  });

  function nearEnd(e: Event & { currentTarget: HTMLElement }) {
    const el = e.currentTarget;
    if (
      !loading &&
      page()?.more &&
      el.scrollHeight - el.scrollTop - el.clientHeight < LOAD_MORE_PX
    )
      load(rows().length);
  }

  return (
    <TabLayout
      query={props.query}
      onQuery={props.onQuery}
      trailing={<FollowerFilterMenu value={filter()} onChange={setFilter} />}
      footer={props.footer}
      onScroll={nearEnd}
    >
      <Show when={page()} fallback={<Loading block />}>
        <Show
          when={rows().length}
          fallback={
            <EmptyState
              variant="list"
              body={t(
                filter() === "unfollowed"
                  ? "PEOPLE_UNFOLLOWED_EMPTY"
                  : "PEOPLE_FOLLOWERS_EMPTY",
              )}
            />
          }
        >
          <For each={rows()}>
            {(follower) => (
              <PersonRow
                user={follower.user}
                detail={detail(follower)}
                action={
                  follower.state.kind === "following" ? (
                    <RowTime at={follower.followedAt} />
                  ) : undefined
                }
                onShowUserCard={props.onShowUserCard}
                onUserContextMenu={props.onUserContextMenu}
              />
            )}
          </For>
        </Show>
      </Show>
    </TabLayout>
  );
}
