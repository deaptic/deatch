import { children, type JSX, Show } from "solid-js";
import { t } from "../shared/i18n/index.ts";
import Button, { type ButtonVariant } from "./Button.tsx";
import Dialog from "./Dialog.tsx";
import { createSubmission } from "./createSubmission.ts";

type Props = {
  title: string;
  description?: string;
  submitLabel: string;
  submitVariant?: ButtonVariant;
  canSubmit: boolean;
  onSubmit: () => Promise<unknown>;
  onClose: () => void;
  children?: JSX.Element;
};

export default function FormDialog(props: Props) {
  const content = children(() => props.children);
  const submission = createSubmission({
    run: () => props.onSubmit(),
    done: () => props.onClose(),
  });
  const close = submission.closeUnlessBusy(() => props.onClose());
  return (
    <Dialog
      title={props.title}
      description={props.description}
      onClose={close}
      error={submission.error()}
      busy={submission.busy()}
      onEdit={submission.clearError}
      onSubmit={() => {
        if (props.canSubmit) void submission.submit();
      }}
      actions={
        <>
          <Button
            variant="neutral"
            disabled={submission.busy()}
            onClick={close}
          >
            {t("UI_CANCEL_LABEL")}
          </Button>
          <Button
            ref={submission.button}
            type="submit"
            variant={props.submitVariant}
            disabled={!props.canSubmit || submission.busy()}
            loading={submission.slow()}
          >
            {props.submitLabel}
          </Button>
        </>
      }
    >
      <Show when={content.toArray().length}>
        <div class="flex flex-col gap-4">{content()}</div>
      </Show>
    </Dialog>
  );
}
