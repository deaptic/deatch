import { Search } from "lucide-solid";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  on,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import * as shortcuts from "../../shared/keyboard/shortcuts.ts";
import { createListbox } from "../../shared/solid/createListbox.ts";
import { users } from "../users/index.ts";
import {
  LiveBadge,
  channelsInOrder,
  streamForUserId,
} from "../channels/index.ts";
import { pinnedChannels } from "../preferences/index.ts";
import { pins } from "../rail/index.ts";
import * as link from "../link/index.ts";
import { user } from "../users/index.ts";
import { liveLine } from "../../shared/format/stream.ts";
import type { JSX } from "solid-js";
import type { User } from "../../shared/types/index.ts";
import { type QuickSwitchRow, quickSwitchRows, uniqueUsers } from "./model.ts";
import Avatar from "../../kit/Avatar.tsx";
import { avatarZoom } from "../../shared/avatar.ts";
import { createChannelLink } from "../menus/index.ts";
import Field from "../../kit/Field.tsx";
import Loading from "../../kit/Loading.tsx";
import Modal from "../../kit/Modal.tsx";
import { autofocus } from "../../shared/solid/focus.ts";
import Kbd from "../../kit/Kbd.tsx";
import { Dynamic } from "solid-js/web";
import { type PaletteAction, paletteActions } from "./paletteActions.ts";
import { t } from "../../shared/i18n/index.ts";
import EmptyState from "../../kit/EmptyState.tsx";
import OptionRow from "../../kit/OptionRow.tsx";
import PaletteList from "../../kit/PaletteList.tsx";
import Text from "../../kit/Text.tsx";
import { usage } from "../usage/index.ts";

type Props = {
  onSelect: (ch: User) => void;
  onClose: () => void;
};

export default function QuickSwitch(props: Props) {
  const [query, setQuery] = createSignal("");
  const [searching, setSearching] = createSignal(false);
  const [missing, setMissing] = createSignal<string | null>(null);

  const actions = createMemo(paletteActions);
  const rows = createMemo(() =>
    quickSwitchRows(
      uniqueUsers([...channelsInOrder(), ...link.tabs(), user()]),
      actions(),
      query(),
    ),
  );

  const listbox = createListbox({
    count: () => rows().length,
  });

  createEffect(on(query, () => listbox.setActive(0)));

  function choose(channel: User, pin: boolean) {
    if (pin) pins.add(channel);
    props.onSelect(channel);
    props.onClose();
  }

  async function open(row: QuickSwitchRow<PaletteAction>, pin: boolean) {
    if (row.kind === "channel") {
      choose(row.user, pin);
      return;
    }
    if (row.kind === "action") {
      props.onClose();
      row.action.run();
      return;
    }
    setSearching(true);
    const lookup = await users.findByLogin(row.query);
    setSearching(false);
    if (lookup.status === "found") choose(lookup.user, pin);
    else setMissing(row.query);
  }

  onMount(() => {
    usage.mark("quick_switch.opened");
    const unbind = shortcuts.bindScope("quickSwitchOpen", {
      up: () => listbox.move(-1),
      down: () => listbox.move(1),
      enter: () => {
        const row = rows()[listbox.active()];
        if (row) void open(row, false);
      },
    });
    const unbindPin = shortcuts.register(
      "quickSwitch::openPinned",
      () => {
        const row = rows()[listbox.active()];
        if (row) void open(row, true);
      },
      "quickSwitchOpen",
    );
    onCleanup(() => {
      unbind();
      unbindPin();
    });
  });

  return (
    <Modal
      variant="palette"
      label={t("QUICK_SWITCH_LABEL")}
      onClose={props.onClose}
    >
      <div class="shrink-0 flex flex-col">
        <Field
          size="lg"
          {...listbox.field}
          icon={<Search />}
          ref={autofocus}
          placeholder={t("QUICK_SWITCH_PLACEHOLDER")}
          value={query()}
          onInput={(e) => setQuery(e.currentTarget.value)}
          trailing={<Kbd size="sm" combo="escape" />}
        />
      </div>
      <PaletteList {...listbox.list}>
        <Show
          when={rows().length > 0}
          fallback={
            <EmptyState variant="palette" body={t("QUICK_SWITCH_EMPTY")} />
          }
        >
          <For each={rows()}>
            {(row, i) => {
              const channelLink = createChannelLink(() =>
                row.kind === "channel" ? row.user : undefined,
              );
              return (
                <OptionRow
                  {...listbox.option(i)}
                  onMouseMove={() => listbox.setActive(i())}
                  onClick={(e) => void open(row, e.ctrlKey)}
                  onContextMenu={channelLink.handlers.onContextMenu}
                  onAuxClick={channelLink.handlers.onAuxClick}
                  size="lg"
                  active={listbox.active() === i()}
                >
                  <Show when={row.kind === "action" ? row.action : null}>
                    {(action) => (
                      <>
                        <RowIcon>
                          <Dynamic component={action().icon} class="size-4" />
                        </RowIcon>
                        <Text
                          size="md"
                          bold
                          tone="primary"
                          truncate
                          class="flex-1 min-w-0"
                        >
                          {action().label}
                        </Text>
                        <Show when={action().detail}>
                          <Text size="sm" tone="faint" class="shrink-0">
                            {action().detail}
                          </Text>
                        </Show>
                      </>
                    )}
                  </Show>
                  <Show when={row.kind === "search"}>
                    <>
                      <RowIcon>
                        <Show
                          when={!searching()}
                          fallback={<Loading size="xs" />}
                        >
                          <Search class="size-4" />
                        </Show>
                      </RowIcon>
                      <span class="flex-1 min-w-0 flex flex-col">
                        <Text size="md" bold tone="primary" truncate>
                          {t("QUICK_SWITCH_SEARCH_TWITCH_LABEL", {
                            query: query().trim(),
                          })}
                        </Text>
                        <Show
                          when={missing() === query().trim()}
                          fallback={
                            <Text size="sm" tone="soft">
                              {t("QUICK_SWITCH_NOT_IN_RAIL_LABEL")}
                            </Text>
                          }
                        >
                          <Text size="sm" tone="negative">
                            {t("QUICK_SWITCH_NOT_FOUND_ERROR")}
                          </Text>
                        </Show>
                      </span>
                    </>
                  </Show>
                  <Show when={row.kind === "channel" ? row : null}>
                    {(r) => {
                      const stream = () => streamForUserId(r().user.id);
                      return (
                        <>
                          <Avatar
                            src={r().user.profileImageUrl}
                            zoom={avatarZoom(r().user.profileImageUrl)}
                            alt={r().user.displayName}
                            size="sm"
                          >
                            <LiveBadge live={!!stream()} />
                          </Avatar>
                          <span class="flex-1 min-w-0 flex flex-col">
                            <Text size="md" bold tone="primary" truncate>
                              {r().user.displayName}
                            </Text>
                            <Text
                              size="sm"
                              truncate
                              tone={stream() ? "negative" : "soft"}
                            >
                              <Show
                                when={stream()}
                                fallback={t("QUICK_SWITCH_OFFLINE_STATUS")}
                              >
                                {(s) =>
                                  liveLine(s().game.name, s().viewerCount)
                                }
                              </Show>
                              <Show
                                when={pinnedChannels().includes(r().user.id)}
                              >
                                {` · ${t("QUICK_SWITCH_PINNED_LABEL")}`}
                              </Show>
                            </Text>
                          </span>
                        </>
                      );
                    }}
                  </Show>
                  <Show when={listbox.active() === i()}>
                    <Kbd size="sm" combo="enter" />
                  </Show>
                  {channelLink.menu()}
                </OptionRow>
              );
            }}
          </For>
        </Show>
      </PaletteList>
      <div class="shrink-0 flex items-center gap-4 pt-2.5 mt-2 px-1 text-sm text-ink-faint">
        <span class="flex items-center gap-1.5">
          <Kbd size="sm" combo="up" />
          <Kbd size="sm" combo="down" /> {t("QUICK_SWITCH_MOVE_HINT")}
        </span>
        <span class="flex items-center gap-1.5">
          <Kbd size="sm" combo="enter" /> {t("QUICK_SWITCH_OPEN_HINT")}
        </span>
        <span class="flex items-center gap-1.5">
          <Kbd size="sm" combo="ctrl-enter" /> {t("QUICK_SWITCH_OPEN_PIN_HINT")}
        </span>
      </div>
    </Modal>
  );
}

function RowIcon(props: { children: JSX.Element }) {
  return (
    <span class="size-8 shrink-0 rounded-full bg-picture grid place-items-center text-ink-soft">
      {props.children}
    </span>
  );
}
