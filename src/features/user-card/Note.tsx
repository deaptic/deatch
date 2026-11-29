import { Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import { MAX_NOTE_LENGTH, note, setNote } from "../preferences/index.ts";
import Text from "../../kit/Text.tsx";
import Textarea from "../../kit/Textarea.tsx";
import { createInlineEdit } from "./inlineEdit.ts";

type Props = {
  chatterId: string;
  editing: boolean;
  onEdit: (editing: boolean) => void;
};

function NoteField(props: { chatterId: string; onDone: () => void }) {
  const edit = createInlineEdit({
    save: (value) => setNote(props.chatterId, value),
    done: props.onDone,
  });
  return (
    <Textarea
      {...edit}
      value={note(props.chatterId) ?? ""}
      placeholder={t("USER_CARD_NOTE_PLACEHOLDER")}
      maxLength={MAX_NOTE_LENGTH}
      aria-label={t("USER_CARD_NOTE_LABEL")}
    />
  );
}

export default function Note(props: Props) {
  return (
    <Show
      when={!props.editing}
      fallback={
        <NoteField
          chatterId={props.chatterId}
          onDone={() => props.onEdit(false)}
        />
      }
    >
      <Show when={note(props.chatterId)}>
        {(text) => (
          <button
            type="button"
            class="flex text-left cursor-pointer"
            onClick={() => props.onEdit(true)}
          >
            <Text size="sm" tone="primary" italic clamp={3} wrap="pre">
              {text()}
            </Text>
          </button>
        )}
      </Show>
    </Show>
  );
}
