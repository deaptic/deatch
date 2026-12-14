import { Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import Button from "../../kit/Button.tsx";
import Dialog from "../../kit/Dialog.tsx";
import * as translate from "./store.ts";

export default function TranslatePrompt() {
  return (
    <Show when={translate.asking()}>
      <Dialog
        title={t("FEED_TRANSLATE_PROMPT_TITLE")}
        description={t("FEED_TRANSLATE_PROMPT_DESCRIPTION")}
        onClose={translate.cancel}
        onSubmit={translate.confirm}
        actions={
          <>
            <Button type="button" variant="neutral" onClick={translate.cancel}>
              {t("FEED_TRANSLATE_PROMPT_CANCEL_LABEL")}
            </Button>
            <Button type="submit" variant="accent">
              {t("FEED_TRANSLATE_PROMPT_CONFIRM_LABEL")}
            </Button>
          </>
        }
      />
    </Show>
  );
}
