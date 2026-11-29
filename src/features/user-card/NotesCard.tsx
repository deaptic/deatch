import { For, Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import { knownUser, users } from "../users/index.ts";
import {
  nickname,
  note,
  notedUserIds,
  setNickname,
  setNote,
} from "../preferences/index.ts";
import Button from "../../kit/Button.tsx";
import Card from "../../kit/Card.tsx";
import CardLabel from "../../kit/CardLabel.tsx";
import FormRow from "../../kit/FormRow.tsx";
import Text from "../../kit/Text.tsx";

const nameOf = (id: string) => knownUser(id)?.displayName ?? id;

function forget(id: string) {
  setNickname(id, "");
  setNote(id, "");
}

export default function NotesCard() {
  users.ensure(notedUserIds);
  const sorted = () =>
    notedUserIds().toSorted((a, b) => nameOf(a).localeCompare(nameOf(b)));
  return (
    <Card>
      <CardLabel>{t("SETTINGS_ACCOUNT_NOTES_TITLE")}</CardLabel>
      <Show
        when={sorted().length}
        fallback={
          <div class="px-4 pt-1 pb-3">
            <Text as="p" size="md" tone="soft">
              {t("SETTINGS_ACCOUNT_NOTES_EMPTY")}
            </Text>
          </div>
        }
      >
        <For each={sorted()}>
          {(id) => (
            <FormRow
              label={
                nickname(id) ? `${nickname(id)} (${nameOf(id)})` : nameOf(id)
              }
              description={note(id)}
              clampDescription
            >
              <Button variant="neutral" size="sm" onClick={() => forget(id)}>
                {t("SETTINGS_ACCOUNT_NOTES_REMOVE_LABEL")}
              </Button>
            </FormRow>
          )}
        </For>
      </Show>
    </Card>
  );
}
