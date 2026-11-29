import { Show } from "solid-js";
import { Pencil } from "lucide-solid";
import type { Subscription, User } from "../../shared/types/index.ts";
import { t } from "../../shared/i18n/index.ts";
import { DisplayName } from "../message/index.ts";
import {
  MAX_NICKNAME_LENGTH,
  nickname,
  setNickname,
} from "../preferences/index.ts";
import Text from "../../kit/Text.tsx";
import Field from "../../kit/Field.tsx";
import IconButton from "../../kit/IconButton.tsx";
import { createInlineEdit } from "./inlineEdit.ts";

type Props = {
  chatterId: string;
  user: User | null;
  color: string | undefined;
  subscription: Subscription | null;
  editing: boolean;
  onEdit: (editing: boolean) => void;
};

function NicknameField(props: {
  chatterId: string;
  placeholder: string;
  onDone: () => void;
}) {
  const edit = createInlineEdit({
    save: (value) => setNickname(props.chatterId, value),
    done: props.onDone,
  });
  return (
    <Field
      {...edit}
      size="sm"
      variant="inline"
      class="w-full"
      value={nickname(props.chatterId) ?? ""}
      placeholder={props.placeholder}
      maxLength={MAX_NICKNAME_LENGTH}
      aria-label={t("USER_CARD_NICKNAME_LABEL")}
    />
  );
}

export default function Identity(props: Props) {
  return (
    <div class="min-w-0 flex flex-col leading-tight">
      <Show
        when={props.user}
        fallback={
          <Text size="lg" bold tone="primary" truncate>
            {props.chatterId}
          </Text>
        }
      >
        {(user) => (
          <Show
            when={!props.editing}
            fallback={
              <NicknameField
                chatterId={props.chatterId}
                placeholder={user().displayName}
                onDone={() => props.onEdit(false)}
              />
            }
          >
            <div class="group min-w-0 flex items-center gap-1">
              <Text truncate size="lg" class="min-w-0">
                <DisplayName
                  login={user().login}
                  displayName={user().displayName}
                  color={props.color}
                  userId={props.chatterId}
                />
              </Text>
              <IconButton
                label={t("USER_CARD_SET_NICKNAME_LABEL")}
                size="sm"
                reveal
                onClick={() => props.onEdit(true)}
              >
                <Pencil class="size-4" />
              </IconButton>
            </div>
          </Show>
        )}
      </Show>
      <Show when={props.user}>
        {(user) => (
          <Text truncate size="sm" tone="faint">
            {nickname(props.chatterId)
              ? `@${user().login} · ${user().displayName}`
              : `@${user().login}`}
          </Text>
        )}
      </Show>
      <Show when={props.subscription}>
        {(sub) => (
          <Text truncate size="sm" tone="soft">
            {t("USER_CARD_SUBSCRIBER_STATUS", {
              tier: sub().tier,
              gifter: sub().gifterName ?? "",
              gifted: String(sub().gifterName !== null),
            })}
          </Text>
        )}
      </Show>
    </div>
  );
}
