import { createSignal, onMount, Show } from "solid-js";
import { t } from "../../../shared/i18n/index.ts";
import Page from "../../../kit/Page.tsx";
import Card from "../../../kit/Card.tsx";
import FormRow from "../../../kit/FormRow.tsx";
import Toggle from "../../../kit/Toggle.tsx";
import Button from "../../../kit/Button.tsx";
import { developerMode, setDeveloperMode } from "../../preferences/index.ts";
import * as promos from "../../promos/index.ts";
import Text from "../../../kit/Text.tsx";
import { DEVELOPER_ID } from "../../../shared/remote.ts";
import { user } from "../../users/index.ts";
import * as remote from "../../remote/index.ts";
import RemoteSettingsCard from "./RemoteSettingsCard.tsx";

export default function DeveloperSettings() {
  const [resetCount, setResetCount] = createSignal<number | null>(null);
  const isDeveloper = () => user()?.id === DEVELOPER_ID;
  onMount(() => {
    if (isDeveloper() && !remote.received()) remote.refresh();
  });

  return (
    <Page title={t("SETTINGS_DEVELOPER_TITLE")}>
      <Card>
        <FormRow
          label={t("SETTINGS_DEVELOPER_MODE_LABEL")}
          description={t("SETTINGS_DEVELOPER_MODE_DESCRIPTION")}
        >
          <Toggle
            label={t("SETTINGS_DEVELOPER_MODE_LABEL")}
            checked={developerMode()}
            onChange={setDeveloperMode}
          />
        </FormRow>
        <Show when={developerMode()}>
          <FormRow
            label={t("SETTINGS_DEVELOPER_RESET_PROMOS_LABEL")}
            description={t("SETTINGS_DEVELOPER_RESET_PROMOS_DESCRIPTION")}
          >
            <div class="flex items-center gap-3">
              <Show when={resetCount() !== null}>
                <Text size="sm" tone="soft">
                  {t("SETTINGS_DEVELOPER_RESET_DONE_STATUS", {
                    count: resetCount(),
                  })}
                </Text>
              </Show>
              <Button
                variant="neutral"
                size="sm"
                onClick={() => setResetCount(promos.reset())}
              >
                {t("SETTINGS_DEVELOPER_RESET_LABEL")}
              </Button>
            </div>
          </FormRow>
        </Show>
      </Card>
      <Show when={isDeveloper() && remote.received()}>
        <RemoteSettingsCard />
      </Show>
    </Page>
  );
}
