import { createSignal, For, Show } from "solid-js";
import { createStore } from "solid-js/store";
import { type MessageKey, t } from "../../../shared/i18n/index.ts";
import Card from "../../../kit/Card.tsx";
import CardLabel from "../../../kit/CardLabel.tsx";
import FormRow from "../../../kit/FormRow.tsx";
import Toggle from "../../../kit/Toggle.tsx";
import Textarea from "../../../kit/Textarea.tsx";
import Button from "../../../kit/Button.tsx";
import ErrorBanner from "../../../kit/ErrorBanner.tsx";
import Text from "../../../kit/Text.tsx";
import { createSubmission } from "../../../kit/createSubmission.ts";
import { MAX_NOTICE, REMOTE_SWITCHES } from "../../../shared/remote.ts";
import type { RemoteSwitch } from "../../../shared/types/index.ts";
import { PROVIDER_NAMES } from "../../emotes/index.ts";
import * as remote from "../../remote/index.ts";

type Group = "integrations" | "data";

const GROUP_TITLES: Record<Group, MessageKey> = {
  integrations: "SETTINGS_REMOTE_INTEGRATIONS_TITLE",
  data: "SETTINGS_REMOTE_DATA_TITLE",
};

const SWITCHES: Record<RemoteSwitch, { group: Group; label: () => string }> = {
  sevenTv: { group: "integrations", label: () => PROVIDER_NAMES.sevenTv },
  betterTtv: { group: "integrations", label: () => PROVIDER_NAMES.betterTtv },
  frankerFaceZ: {
    group: "integrations",
    label: () => PROVIDER_NAMES.frankerFaceZ,
  },
  errorReports: {
    group: "data",
    label: () => t("SETTINGS_SYSTEM_ERROR_REPORTS_LABEL"),
  },
  usageStats: {
    group: "data",
    label: () => t("SETTINGS_SYSTEM_USAGE_STATS_LABEL"),
  },
};

const switchesIn = (group: Group) =>
  REMOTE_SWITCHES.filter((name) => SWITCHES[name].group === group);

export default function RemoteSettingsCard() {
  const [draft, setDraft] = createStore(remote.draftOf(remote.config()));
  const [saved, setSaved] = createSignal(false);
  const previewed = () => remote.configOf(draft, remote.config(), 0).notice;
  const submission = createSubmission({
    run: () => remote.save(remote.configOf(draft, remote.config(), Date.now())),
    done: () => setSaved(true),
  });
  const change = (edit: () => void) => {
    setSaved(false);
    submission.clearError();
    edit();
  };
  const setOn = (name: RemoteSwitch, on: boolean) =>
    change(() =>
      setDraft("off", (off) =>
        on ? off.filter((n) => n !== name) : [...off, name],
      ),
    );

  return (
    <Card>
      <div class="px-4 pt-3">
        <Text size="sm" tone="soft">
          {t("SETTINGS_REMOTE_DESCRIPTION")}
        </Text>
      </div>
      <CardLabel>{t("SETTINGS_REMOTE_UPDATES_TITLE")}</CardLabel>
      <FormRow
        label={t("SETTINGS_REMOTE_PAUSE_LABEL")}
        description={t("SETTINGS_REMOTE_PAUSE_DESCRIPTION")}
      >
        <Toggle
          label={t("SETTINGS_REMOTE_PAUSE_LABEL")}
          checked={draft.paused}
          onChange={(paused) => change(() => setDraft("paused", paused))}
        />
      </FormRow>
      <For each={Object.keys(GROUP_TITLES) as Group[]}>
        {(group) => (
          <>
            <CardLabel>{t(GROUP_TITLES[group])}</CardLabel>
            <For each={switchesIn(group)}>
              {(name) => (
                <FormRow label={SWITCHES[name].label()}>
                  <Toggle
                    label={SWITCHES[name].label()}
                    checked={!draft.off.includes(name)}
                    onChange={(on) => setOn(name, on)}
                  />
                </FormRow>
              )}
            </For>
          </>
        )}
      </For>
      <CardLabel>{t("SETTINGS_REMOTE_NOTICE_TITLE")}</CardLabel>
      <FormRow
        label={t("SETTINGS_REMOTE_NOTICE_LABEL")}
        description={t("SETTINGS_REMOTE_NOTICE_DESCRIPTION")}
        layout="stacked"
      >
        <div class="flex flex-col gap-2">
          <Textarea
            value={draft.notice}
            maxLength={MAX_NOTICE}
            placeholder={t("SETTINGS_REMOTE_NOTICE_PLACEHOLDER")}
            onInput={(e) =>
              change(() => setDraft("notice", e.currentTarget.value))
            }
          />
          <Show when={previewed()}>
            {(shown) => (
              <remote.NoticeStrip text={shown().en} onDismiss={() => {}} />
            )}
          </Show>
        </div>
      </FormRow>
      <div class="flex flex-col gap-3 px-4 py-3">
        <Show when={submission.error()}>
          {(message) => <ErrorBanner message={message()} />}
        </Show>
        <div class="flex items-center justify-end gap-3">
          <Show when={saved()}>
            <Text size="sm" tone="soft">
              {t("SETTINGS_REMOTE_SAVED_STATUS")}
            </Text>
          </Show>
          <Button
            ref={submission.button}
            variant="accent"
            size="sm"
            disabled={submission.busy()}
            onClick={() => void submission.submit()}
          >
            {t("SETTINGS_REMOTE_SAVE_LABEL")}
          </Button>
        </div>
      </div>
    </Card>
  );
}
