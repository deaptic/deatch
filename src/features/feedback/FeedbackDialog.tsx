import { createSignal, Show } from "solid-js";
import { locale, t } from "../../shared/i18n/index.ts";
import type { FeedbackKind } from "../../shared/types/index.ts";
import { sendFeedback } from "../../platform/feedback.ts";
import { KINDS, MAX_MESSAGE } from "../../shared/feedback.ts";
import FormDialog from "../../kit/FormDialog.tsx";
import FormRow from "../../kit/FormRow.tsx";
import LabeledField from "../../kit/LabeledField.tsx";
import Segmented from "../../kit/Segmented.tsx";
import Textarea from "../../kit/Textarea.tsx";
import Toggle from "../../kit/Toggle.tsx";
import { user } from "../users/index.ts";
import { dismissPromo } from "../preferences/index.ts";
import type { Draft } from "./store.ts";
import { pageOf } from "./page.ts";
import { activeView, settingsSection } from "../navigation/index.ts";
import { usage } from "../usage/index.ts";

export default function FeedbackDialog(props: {
  start: Draft;
  onClose: () => void;
}) {
  const [kind, setKind] = createSignal<FeedbackKind>(props.start.kind);
  const [message, setMessage] = createSignal(props.start.message);
  const [withName, setWithName] = createSignal(false);

  const send = () => {
    const me = user();
    return sendFeedback({
      kind: kind(),
      message: message().trim(),
      language: locale(),
      page: pageOf(activeView(), settingsSection()),
      sender: withName() && me ? { id: me.id, login: me.login } : null,
    }).then(() => {
      dismissPromo("feedback");
      usage.mark("feedback.sent");
    });
  };

  return (
    <FormDialog
      title={t("FEEDBACK_TITLE")}
      description={t("FEEDBACK_DESCRIPTION")}
      submitLabel={t("FEEDBACK_SEND_LABEL")}
      canSubmit={message().trim().length > 0}
      onSubmit={send}
      onClose={props.onClose}
    >
      <Segmented
        label={t("FEEDBACK_KIND_LABEL")}
        value={kind()}
        options={KINDS.map((value) => ({
          value,
          label: t("FEEDBACK_KIND_VALUE", { kind: value }),
        }))}
        onChange={setKind}
      />
      <LabeledField label={t("FEEDBACK_MESSAGE_LABEL")}>
        <Textarea
          rows={6}
          maxLength={MAX_MESSAGE}
          placeholder={t("FEEDBACK_MESSAGE_PLACEHOLDER")}
          value={message()}
          onInput={(e) => setMessage(e.currentTarget.value)}
        />
      </LabeledField>
      <Show when={user()}>
        <FormRow
          label={t("FEEDBACK_SENDER_LABEL")}
          description={t("FEEDBACK_SENDER_DESCRIPTION")}
        >
          <Toggle
            label={t("FEEDBACK_SENDER_LABEL")}
            checked={withName()}
            onChange={setWithName}
          />
        </FormRow>
      </Show>
    </FormDialog>
  );
}
