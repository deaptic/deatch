import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import Field from "../../../kit/Field.tsx";
import Suggestions, { type SuggestionsApi } from "../../../kit/Suggestions.tsx";
import { fieldFrom } from "../../../shared/solid/createListbox.ts";
import { variableQueryAt } from "../template.ts";
import {
  VARIABLES,
  variableSyntax,
  templateProblems,
  type TriggerVariable,
} from "../variables.ts";
import { t } from "../../../shared/i18n/index.ts";
import Text from "../../../kit/Text.tsx";

export type Insert = (variable: TriggerVariable) => void;

export type Targeting = {
  onActivate: (insert: Insert) => void;
  onRelease: (insert: Insert) => void;
};

type Props = Targeting & {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
};

const inserted = (variable: TriggerVariable) =>
  variable.arg === "required" ? variableSyntax(variable) : `{${variable.name}}`;

export default function ResponseField(props: Props) {
  let input: HTMLInputElement | undefined;
  const [caret, setCaret] = createSignal(0);
  const [dismissed, setDismissed] = createSignal(false);
  const [api, setApi] = createSignal<SuggestionsApi>();
  const listField = fieldFrom(() => api()?.field);

  const query = () =>
    dismissed() ? null : variableQueryAt(props.value, caret());
  const matching = createMemo(() => {
    const q = query();
    return q ? VARIABLES.filter((m) => m.name.startsWith(q.query)) : [];
  });
  const found = createMemo(() => templateProblems(props.value));

  function track(el: HTMLInputElement) {
    setCaret(el.selectionStart ?? el.value.length);
  }

  function replace(start: number, end: number, text: string) {
    const next = props.value.slice(0, start) + text + props.value.slice(end);
    const at = start + text.length;
    props.onChange(next);
    setCaret(at);
    queueMicrotask(() => {
      input?.focus();
      input?.setSelectionRange(at, at);
    });
  }

  function pick(variable: TriggerVariable) {
    const q = query();
    if (q) replace(q.start, caret(), inserted(variable));
  }

  const insertAtCaret: Insert = (variable) => {
    setDismissed(true);
    replace(caret(), caret(), inserted(variable));
  };
  onCleanup(() => props.onRelease(insertAtCaret));

  return (
    <div class="flex-1 min-w-0 flex flex-col gap-2">
      <div class="relative">
        <Show when={matching().length > 0}>
          <Suggestions
            suggestions={matching}
            onSelect={pick}
            onClose={() => setDismissed(true)}
            ownsEscape
            ref={setApi}
            renderItem={(m) => (
              <span class="flex items-baseline gap-2 min-w-0">
                <Text bold tone="primary">
                  {variableSyntax(m)}
                </Text>
                <Text truncate size="sm" tone="soft">
                  {t(m.description)}
                </Text>
              </span>
            )}
          />
        </Show>
        <Field
          ref={input}
          class="w-full"
          placeholder={props.placeholder}
          value={props.value}
          {...listField}
          onInput={(e) => {
            setDismissed(false);
            props.onChange(e.currentTarget.value);
            track(e.currentTarget);
          }}
          onKeyDown={(e) => {
            if (matching().length > 0) api()?.handleKey(e);
          }}
          onKeyUp={(e) => track(e.currentTarget)}
          onClick={(e) => track(e.currentTarget)}
          onFocus={() => props.onActivate(insertAtCaret)}
          onBlur={() => setDismissed(true)}
        />
      </div>
      <For each={found()}>
        {(problem) => (
          <Text as="p" size="sm" tone="negative">
            {t("SETTINGS_TRIGGERS_PROBLEM_ERROR", {
              kind: problem.kind,
              raw: problem.raw,
            })}
          </Text>
        )}
      </For>
    </div>
  );
}
