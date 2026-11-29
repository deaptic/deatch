import {
  createEffect,
  createSignal,
  For,
  type JSX,
  on,
  Show,
  useContext,
} from "solid-js";
import { FilterQuery } from "./filterQuery.ts";
import { ChevronLeft, ChevronRight, Search } from "lucide-solid";
import { t } from "../shared/i18n/index.ts";
import Card from "./Card.tsx";
import CardLabel from "./CardLabel.tsx";
import Field from "./Field.tsx";
import IconButton from "./IconButton.tsx";
import Text from "./Text.tsx";
import Divider from "./Divider.tsx";
import { listPage } from "./listPage.ts";

const PAGE_SIZE = 5;

type Props<T> = {
  title: string;
  empty: string;
  items: readonly T[];
  textOf: (item: T) => string;
  children: (item: T) => JSX.Element;
};

function Message(props: { children: string }) {
  return (
    <div class="px-4 pt-2 pb-5">
      <Text as="p" size="md" tone="soft">
        {props.children}
      </Text>
    </div>
  );
}

export default function ListCard<T>(props: Props<T>) {
  const settingsQuery = useContext(FilterQuery);
  const [query, setQuery] = createSignal("");
  const [page, setPage] = createSignal(0);
  const activeQuery = () => query() || settingsQuery();
  createEffect(on(activeQuery, () => setPage(0), { defer: true }));
  const view = () =>
    listPage(props.items, props.textOf, activeQuery(), page(), PAGE_SIZE);
  const searchable = () => props.items.length > PAGE_SIZE || query() !== "";

  return (
    <Card>
      <CardLabel>{props.title}</CardLabel>
      <Show
        when={props.items.length}
        fallback={<Message>{props.empty}</Message>}
      >
        <Show when={searchable()}>
          <div class="px-4 pt-3 pb-3 flex">
            <Field
              class="flex-1"
              icon={<Search />}
              value={query()}
              onInput={(e) => setQuery(e.currentTarget.value)}
              placeholder={t("UI_SEARCH_PLACEHOLDER")}
              aria-label={t("UI_SEARCH_PLACEHOLDER")}
            />
          </div>
        </Show>
        <Show
          when={view().items.length}
          fallback={<Message>{t("UI_NO_MATCHES_EMPTY")}</Message>}
        >
          <div class="pb-2">
            <FilterQuery.Provider value={() => ""}>
              <For each={view().items}>{(item) => props.children(item)}</For>
            </FilterQuery.Provider>
          </div>
        </Show>
        <Show when={view().pages > 1}>
          <Divider class="mx-4" />
          <div class="px-4 py-3 flex items-center justify-between gap-4">
            <Text size="sm" tone="soft" tabular>
              {t("UI_PAGE_RANGE_VALUE", {
                from: view().from,
                to: view().to,
                total: view().total,
              })}
            </Text>
            <div class="flex gap-1">
              <IconButton
                label={t("UI_PREVIOUS_PAGE_LABEL")}
                size="sm"
                disabled={view().page === 0}
                onClick={() => setPage(view().page - 1)}
              >
                <ChevronLeft class="size-4" />
              </IconButton>
              <IconButton
                label={t("UI_NEXT_PAGE_LABEL")}
                size="sm"
                disabled={view().page >= view().pages - 1}
                onClick={() => setPage(view().page + 1)}
              >
                <ChevronRight class="size-4" />
              </IconButton>
            </div>
          </div>
        </Show>
      </Show>
    </Card>
  );
}
