import { t } from "../../../shared/i18n/index.ts";
import { createSignal } from "solid-js";
import Card from "../../../kit/Card.tsx";
import CardLabel from "../../../kit/CardLabel.tsx";
import FormRow from "../../../kit/FormRow.tsx";
import Toggle from "../../../kit/Toggle.tsx";
import FormDialog from "../../../kit/FormDialog.tsx";
import Button from "../../../kit/Button.tsx";
import * as graphics from "../graphics.ts";
import { history } from "../../feed/index.ts";
import { systemHardwareAcceleration } from "../../preferences/index.ts";
import Transition from "../../../kit/Transition.tsx";

export default function AdvancedCard() {
  const [pendingRestart, setPendingRestart] = createSignal<{
    enabled: boolean;
  } | null>(null);
  const [confirmingClear, setConfirmingClear] = createSignal(false);

  return (
    <>
      <Transition when={pendingRestart()}>
        {(pending) => (
          <FormDialog
            title={t("SETTINGS_ADVANCED_HARDWARE_ACCELERATION_CONFIRM_TITLE", {
              enabled: pending().enabled,
            })}
            description={t("SETTINGS_ADVANCED_RESTART_DESCRIPTION")}
            submitLabel={t("SETTINGS_ADVANCED_RESTART_LABEL")}
            canSubmit
            onSubmit={() => graphics.setHardwareAcceleration(pending().enabled)}
            onClose={() => setPendingRestart(null)}
          />
        )}
      </Transition>
      <Card>
        <CardLabel>{t("SETTINGS_ADVANCED_TITLE")}</CardLabel>
        <FormRow
          label={t("SETTINGS_ADVANCED_HARDWARE_ACCELERATION_LABEL")}
          description={t("SETTINGS_ADVANCED_HARDWARE_ACCELERATION_DESCRIPTION")}
        >
          <Toggle
            label={t("SETTINGS_ADVANCED_HARDWARE_ACCELERATION_LABEL")}
            checked={pendingRestart()?.enabled ?? systemHardwareAcceleration()}
            onChange={(enabled) => setPendingRestart({ enabled })}
          />
        </FormRow>
        <FormRow
          label={t("SETTINGS_ADVANCED_FEED_HISTORY_LABEL")}
          description={t("SETTINGS_ADVANCED_FEED_HISTORY_DESCRIPTION")}
        >
          <Button variant="negative" onClick={() => setConfirmingClear(true)}>
            {t("SETTINGS_ADVANCED_CLEAR_HISTORY_LABEL")}
          </Button>
        </FormRow>
      </Card>
      <Transition when={confirmingClear()}>
        {() => (
          <FormDialog
            title={t("SETTINGS_ADVANCED_CLEAR_HISTORY_CONFIRM_TITLE")}
            description={t(
              "SETTINGS_ADVANCED_CLEAR_HISTORY_CONFIRM_DESCRIPTION",
            )}
            submitLabel={t("SETTINGS_ADVANCED_CLEAR_HISTORY_LABEL")}
            submitVariant="negative"
            canSubmit
            onSubmit={history.clear}
            onClose={() => setConfirmingClear(false)}
          />
        )}
      </Transition>
    </>
  );
}
