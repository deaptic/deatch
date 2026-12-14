import { createMemo, For, Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import * as chatters from "./store.ts";
import { groupChatters } from "./model.ts";
import type { UserRef } from "../../shared/types/index.ts";
import Loading from "../../kit/Loading.tsx";
import PersonRow from "./PersonRow.tsx";
import EmptyState from "../../kit/EmptyState.tsx";
import PeopleGroup from "./PeopleGroup.tsx";
import TabLayout, { type TabProps } from "./TabLayout.tsx";

const LOAD_MORE_PX = 400;

const idsOf = (users: UserRef[]) => new Set(users.map((u) => u.id));

export default function ChattersTab(props: TabProps) {
  const list = () => chatters.listFor(props.broadcasterId);
  const groups = createMemo(() =>
    groupChatters(
      list().chatters,
      {
        broadcasterId: props.broadcasterId,
        moderators: idsOf(list().moderators),
        vips: idsOf(list().vips),
      },
      props.query,
    ),
  );

  function nearEnd(e: Event & { currentTarget: HTMLDivElement }) {
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < LOAD_MORE_PX) {
      chatters.loadMore(props.broadcasterId);
    }
  }

  return (
    <TabLayout query={props.query} onQuery={props.onQuery} onScroll={nearEnd}>
      <Show
        when={groups().length}
        fallback={
          <Show when={props.query || list().total} fallback={<Loading block />}>
            <EmptyState variant="list" body={t("CHATTERS_EMPTY")} />
          </Show>
        }
      >
        <For each={groups()}>
          {(group) => (
            <PeopleGroup
              title={t("CHATTERS_GROUP_TITLE", {
                kind: group.kind,
                count: group.users.length,
              })}
            >
              <For each={group.users}>
                {(user) => (
                  <PersonRow
                    user={user}
                    onShowUserCard={props.onShowUserCard}
                    onUserContextMenu={props.onUserContextMenu}
                  />
                )}
              </For>
            </PeopleGroup>
          )}
        </For>
      </Show>
    </TabLayout>
  );
}
