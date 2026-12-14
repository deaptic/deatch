import { Gem, Sword } from "lucide-solid";
import { createResource, For, type JSX, Show } from "solid-js";
import { type MessageKey, t } from "../../shared/i18n/index.ts";
import { createDebounced } from "../../shared/solid/createDebounced.ts";
import { channelSearch } from "../channels/index.ts";
import * as chatters from "./store.ts";
import type { ChatterList, Role } from "./store.ts";
import { feeds } from "../feed/index.ts";
import type { UserRef } from "../../shared/types/index.ts";
import MenuItem from "../../kit/MenuItem.tsx";
import PopoverButton from "../../kit/PopoverButton.tsx";
import Chip from "../../kit/Chip.tsx";
import EmptyState from "../../kit/EmptyState.tsx";
import PersonRow from "./PersonRow.tsx";
import PeopleGroup from "./PeopleGroup.tsx";
import { matchesPerson } from "./model.ts";
import TabLayout, { type TabProps } from "./TabLayout.tsx";

const SEARCH_DELAY_MS = 250;
const MIN_SEARCH = 2;
const SHOWN_RESULTS = 5;

type RoleLook = {
  role: Role;
  label: MessageKey;
  holders: (list: ChatterList) => UserRef[];
  badge: string;
  fallback: () => JSX.Element;
};

const ROLES: RoleLook[] = [
  {
    role: "moderator",
    label: "PEOPLE_ROLE_MOD_LABEL",
    holders: (list) => list.moderators,
    badge: "moderator/1",
    fallback: () => <Sword class="size-3.5" />,
  },
  {
    role: "vip",
    label: "PEOPLE_ROLE_VIP_LABEL",
    holders: (list) => list.vips,
    badge: "vip/1",
    fallback: () => <Gem class="size-3.5" />,
  },
];

export default function RolesTab(props: TabProps) {
  const list = () => chatters.listFor(props.broadcasterId);
  const held = (userId: string) =>
    ROLES.filter((r) => r.holders(list()).some((u) => u.id === userId));
  const icon = (look: RoleLook) => {
    const badge = feeds[props.broadcasterId]?.badges[look.badge];
    return badge ? (
      <img src={badge.url} alt="" class="size-4 object-contain" />
    ) : (
      look.fallback()
    );
  };

  const withRoles = () => {
    const byId = new Map<string, UserRef>();
    for (const look of ROLES) {
      for (const user of look.holders(list())) byId.set(user.id, user);
    }
    return [...byId.values()]
      .filter((u) => matchesPerson(u, props.query))
      .toSorted((a, b) => a.login.localeCompare(b.login));
  };

  const query = createDebounced(() => props.query.trim(), SEARCH_DELAY_MS);
  const [found] = createResource(
    () => (query().length >= MIN_SEARCH ? query() : false),
    (q) => channelSearch.find(q),
  );
  const candidates = () =>
    (found() ?? [])
      .map((c) => c.user)
      .filter((u) => held(u.id).length === 0)
      .slice(0, SHOWN_RESULTS);

  function give(user: UserRef, role: Role) {
    chatters.setRole(props.broadcasterId, user.id, null, role).catch(() => {});
  }

  function take(user: UserRef, role: Role) {
    chatters.setRole(props.broadcasterId, user.id, role, null).catch(() => {});
  }

  const row = (user: UserRef) => {
    const mine = () => held(user.id);
    return (
      <PersonRow
        user={user}
        onShowUserCard={props.onShowUserCard}
        onUserContextMenu={props.onUserContextMenu}
        action={
          <div class="shrink-0 flex items-center gap-1.5">
            <For each={mine()}>
              {(r) => (
                <Chip
                  label={t(r.label)}
                  icon={icon(r)}
                  onRemove={() => take(user, r.role)}
                />
              )}
            </For>
            <Show when={mine().length === 0}>
              <PopoverButton
                variant="menu"
                align="end"
                fit
                tip={false}
                label={t("PEOPLE_GIVE_ROLE_FOR_LABEL", {
                  name: user.displayName,
                })}
                value={t("PEOPLE_GIVE_ROLE_LABEL")}
              >
                {(close) => (
                  <For each={ROLES}>
                    {(r) => (
                      <MenuItem
                        label={t(r.label)}
                        icon={icon(r)}
                        onClick={() => {
                          give(user, r.role);
                          close();
                        }}
                      />
                    )}
                  </For>
                )}
              </PopoverButton>
            </Show>
          </div>
        }
      />
    );
  };

  return (
    <TabLayout query={props.query} onQuery={props.onQuery}>
      <For each={withRoles()}>{row}</For>
      <Show when={candidates().length}>
        <PeopleGroup title={t("PEOPLE_GIVE_ROLE_TITLE")}>
          <For each={candidates()}>{row}</For>
        </PeopleGroup>
      </Show>
      <Show
        when={
          withRoles().length === 0 &&
          candidates().length === 0 &&
          !found.loading
        }
      >
        <EmptyState
          variant="list"
          body={t(
            props.query.trim() ? "PEOPLE_NO_MATCH_EMPTY" : "PEOPLE_ROLES_EMPTY",
          )}
        />
      </Show>
    </TabLayout>
  );
}
