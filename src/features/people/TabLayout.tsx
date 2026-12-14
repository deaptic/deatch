import { Search } from "lucide-solid";
import { children, type JSX, Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import { autofocus } from "../../shared/solid/focus.ts";
import type { UserRef } from "../../shared/types/index.ts";
import Divider from "../../kit/Divider.tsx";
import Field from "../../kit/Field.tsx";

export type TabProps = {
  broadcasterId: string;
  query: string;
  onQuery: (query: string) => void;
  onCount: (count: number, more: boolean) => void;
  onShowUserCard: (x: number, y: number, user: UserRef) => void;
  onUserContextMenu: (x: number, y: number, user: UserRef) => void;
};

type Props = {
  query: string;
  onQuery: (query: string) => void;
  trailing?: JSX.Element;
  footer?: JSX.Element;
  onScroll?: (e: Event & { currentTarget: HTMLDivElement }) => void;
  children: JSX.Element;
};

export default function TabLayout(props: Props) {
  const footer = children(() => props.footer);
  return (
    <div class="flex-1 min-h-0 flex flex-col gap-3">
      <div class="flex items-center gap-2">
        <div class="flex-1 min-w-0 flex flex-col">
          <Field
            ref={autofocus}
            icon={<Search class="size-4" />}
            placeholder={t("PEOPLE_SEARCH_PLACEHOLDER")}
            aria-label={t("PEOPLE_SEARCH_PLACEHOLDER")}
            value={props.query}
            onInput={(e) => props.onQuery(e.currentTarget.value)}
          />
        </div>
        {props.trailing}
      </div>
      <div
        class="flex-1 min-h-0 overflow-y-auto -mx-2 px-2"
        onScroll={(e) => props.onScroll?.(e)}
      >
        {props.children}
      </div>
      <Show when={footer()}>
        <div class="flex flex-col gap-2">
          <Divider />
          {footer()}
        </div>
      </Show>
    </div>
  );
}
