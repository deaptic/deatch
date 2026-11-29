import { createSignal } from "solid-js";
import { warnUser } from "../../platform/twitch/moderation.ts";
import FormDialog from "../../kit/FormDialog.tsx";
import Textarea from "../../kit/Textarea.tsx";
import { autofocus } from "../../shared/solid/focus.ts";
import { submitOnEnter } from "../../kit/submitOnEnter.ts";
import { t } from "../../shared/i18n/index.ts";

type Props = {
  userId: string;
  userName: string;
  broadcasterId: string;
  onClose: () => void;
};

export default function WarnModal(props: Props) {
  const [reason, setReason] = createSignal("");

  return (
    <FormDialog
      title={t("WARN_TITLE", { name: props.userName })}
      description={t("WARN_DESCRIPTION")}
      submitLabel={t("WARN_SUBMIT_LABEL")}
      submitVariant="negative"
      canSubmit={reason().trim().length > 0}
      onSubmit={() =>
        warnUser({
          broadcasterId: props.broadcasterId,
          userId: props.userId,
          reason: reason().trim(),
        })
      }
      onClose={props.onClose}
    >
      <Textarea
        placeholder={t("WARN_REASON_PLACEHOLDER")}
        value={reason()}
        onInput={(e) => setReason(e.currentTarget.value)}
        onKeyDown={submitOnEnter}
        ref={autofocus}
      />
    </FormDialog>
  );
}
