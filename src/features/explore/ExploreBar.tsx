import { Search, X } from "lucide-solid";
import { createMemo, Show } from "solid-js";
import Field from "../../kit/Field.tsx";
import IconButton from "../../kit/IconButton.tsx";
import LanguageSelect from "./ui/LanguageSelect.tsx";
import { autofocus } from "../../shared/solid/focus.ts";
import {
  comboboxFrom,
  type ListboxField,
} from "../../shared/solid/createListbox.ts";
import { liveStreams } from "../channels/index.ts";
import { popular } from "./store.ts";
import { exploreLanguage, setExploreLanguage } from "../preferences/index.ts";
import { orderLanguages } from "./languages.ts";
import { at } from "../../shared/at.ts";
import { t } from "../../shared/i18n/index.ts";

type Props = {
  query: string;
  onQuery: (value: string) => void;
  listbox: ListboxField | undefined;
};

const systemLanguage = () => at(navigator.language.split("-"), 0);

export default function ExploreBar(props: Props) {
  const combobox = comboboxFrom(() => props.listbox);

  const seenLanguages = createMemo<Set<string>>((prev) => {
    const next = new Set(prev);
    for (const s of liveStreams()) next.add(s.language);
    for (const s of popular.streams) next.add(s.language);
    return next.size === prev.size ? prev : next;
  }, new Set());

  const languageOptions = () =>
    orderLanguages(seenLanguages(), [systemLanguage(), exploreLanguage()]);

  return (
    <div class="sticky top-0 z-10 bg-canvas">
      <div class="px-6 py-4 flex items-center gap-2">
        <Field
          size="lg"
          {...combobox}
          class="flex-1 min-w-0 max-w-160"
          icon={<Search />}
          ref={autofocus}
          value={props.query}
          onInput={(e) => props.onQuery(e.currentTarget.value)}
          placeholder={t("EXPLORE_SEARCH_PLACEHOLDER")}
          trailing={
            <Show when={props.query}>
              <IconButton
                label={t("EXPLORE_CLEAR_SEARCH_LABEL")}
                tip={false}
                size="sm"
                onClick={() => props.onQuery("")}
              >
                <X class="size-4" />
              </IconButton>
            </Show>
          }
        />
        <span class="ml-auto shrink-0 flex">
          <LanguageSelect
            value={exploreLanguage()}
            options={languageOptions()}
            onChange={setExploreLanguage}
          />
        </span>
      </div>
    </div>
  );
}
