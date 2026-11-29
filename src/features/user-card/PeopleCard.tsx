import { createSignal, Show } from "solid-js";
import { Pencil, X } from "lucide-solid";
import { t } from "../../shared/i18n/index.ts";
import { knownUser, users } from "../users/index.ts";
import Field from "../../kit/Field.tsx";
import FormRow from "../../kit/FormRow.tsx";
import IconButton from "../../kit/IconButton.tsx";
import Textarea from "../../kit/Textarea.tsx";
import ListCard from "../../kit/ListCard.tsx";
import { createInlineEdit } from "./inlineEdit.ts";

type Props = {
  title: string;
  empty: string;
  ids: () => string[];
  value: (id: string) => string | undefined;
  save: (id: string, value: string) => void;
  maxLength: number;
  multiline?: boolean;
};

const nameOf = (id: string) => knownUser(id)?.displayName ?? id;

function Editor(props: Props & { id: string; onDone: () => void }) {
  const edit = createInlineEdit({
    save: (value) => props.save(props.id, value),
    done: props.onDone,
  });
  const shared = {
    ...edit,
    value: props.value(props.id) ?? "",
    maxLength: props.maxLength,
    "aria-label": props.title,
  };
  return (
    <Show when={props.multiline} fallback={<Field {...shared} size="sm" />}>
      <Textarea {...shared} />
    </Show>
  );
}

function Row(props: Props & { id: string }) {
  const [editing, setEditing] = createSignal(false);
  return (
    <Show
      when={!editing()}
      fallback={
        <FormRow label={nameOf(props.id)} layout="stacked">
          <Editor {...props} onDone={() => setEditing(false)} />
        </FormRow>
      }
    >
      <FormRow
        label={nameOf(props.id)}
        description={props.value(props.id)}
        clampDescription
      >
        <div class="flex gap-1">
          <IconButton
            label={t("SETTINGS_ACCOUNT_PEOPLE_EDIT_LABEL")}
            size="sm"
            onClick={() => setEditing(true)}
          >
            <Pencil class="size-4" />
          </IconButton>
          <IconButton
            label={t("SETTINGS_ACCOUNT_NOTES_REMOVE_LABEL")}
            size="sm"
            onClick={() => props.save(props.id, "")}
          >
            <X class="size-4" />
          </IconButton>
        </div>
      </FormRow>
    </Show>
  );
}

export default function PeopleCard(props: Props) {
  users.ensure(props.ids);
  const sorted = () =>
    props.ids().toSorted((a, b) => nameOf(a).localeCompare(nameOf(b)));
  return (
    <ListCard
      title={props.title}
      empty={props.empty}
      items={sorted()}
      textOf={(id) =>
        `${nameOf(id)} ${knownUser(id)?.login ?? ""} ${props.value(id) ?? ""}`
      }
    >
      {(id) => <Row {...props} id={id} />}
    </ListCard>
  );
}
