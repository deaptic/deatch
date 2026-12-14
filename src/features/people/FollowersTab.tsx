import { createSignal, type JSX, onMount, Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import { Time } from "../../shared/time.ts";
import { formatApproxDuration } from "../../shared/format/duration.ts";
import { formatBytes } from "../../shared/format/size.ts";
import { followerCount, refreshFollowers } from "../channels/index.ts";
import Button from "../../kit/Button.tsx";
import FormDialog from "../../kit/FormDialog.tsx";
import Meter from "../../kit/Meter.tsx";
import Text from "../../kit/Text.tsx";
import Transition from "../../kit/Transition.tsx";
import { fetchEstimate } from "./model.ts";
import * as followerSave from "./followerSave.ts";
import LiveFollowers from "./LiveFollowers.tsx";
import SavedFollowers from "./SavedFollowers.tsx";
import type { TabProps } from "./TabLayout.tsx";

export default function FollowersTab(props: TabProps) {
  const own = () => followerSave.savesFor(props.broadcasterId);
  const saved = () => own() && typeof followerSave.savedAt() === "number";

  onMount(() => {
    if (own()) {
      followerSave.loadSavedAt();
      void refreshFollowers(props.broadcasterId);
    }
  });

  const footer = () =>
    own() ? <SaveFooter broadcasterId={props.broadcasterId} /> : undefined;

  return (
    <Show
      when={saved()}
      fallback={<LiveFollowers {...props} footer={footer()} />}
    >
      <SavedFollowers {...props} footer={footer()} />
    </Show>
  );
}

function FooterLine(props: {
  text: string;
  detail?: string;
  tone?: "faint" | "negative";
  action: JSX.Element;
}) {
  return (
    <div class="flex items-center justify-between gap-3">
      <span class="min-w-0 flex flex-col">
        <Text size="sm" tone={props.tone ?? "soft"} truncate>
          {props.text}
        </Text>
        <Show when={props.detail}>
          <Text size="sm" tone="faint" truncate>
            {props.detail}
          </Text>
        </Show>
      </span>
      {props.action}
    </div>
  );
}

function SaveFooter(props: { broadcasterId: string }) {
  const state = followerSave.state;
  const savedAt = followerSave.savedAt;
  const saving = () => {
    const s = state();
    return s.kind === "saving" ? s : null;
  };
  const estimate = () => {
    const count = followerCount(props.broadcasterId);
    if (count === undefined) return undefined;
    const { seconds, bytes } = fetchEstimate(count);
    return t("PEOPLE_SAVE_OFFER_HINT", {
      count,
      time: formatApproxDuration(seconds),
      size: formatBytes(bytes),
    });
  };
  const progress = (s: { saved: number; total: number }) =>
    t("PEOPLE_SAVE_PROGRESS_STATUS", {
      saved: s.saved,
      total: s.total,
      time: formatApproxDuration(fetchEstimate(s.total - s.saved).seconds),
    });
  const begin = () => void followerSave.begin();
  const changesText = () => {
    const c = followerSave.changes();
    return c ? t("PEOPLE_SAVE_CHANGES_STATUS", { ...c }) : undefined;
  };
  const [stopping, setStopping] = createSignal(false);
  const stopButton = () => (
    <Button variant="ghost" size="sm" onClick={() => setStopping(true)}>
      {t("PEOPLE_STOP_TRACKING_LABEL")}
    </Button>
  );

  return (
    <>
      <Transition when={stopping()}>
        {() => (
          <FormDialog
            title={t("PEOPLE_STOP_TRACKING_CONFIRM_TITLE")}
            description={t("PEOPLE_STOP_TRACKING_CONFIRM_DESCRIPTION")}
            submitLabel={t("PEOPLE_STOP_TRACKING_LABEL")}
            submitVariant="negative"
            canSubmit
            onSubmit={followerSave.clear}
            onClose={() => setStopping(false)}
          />
        )}
      </Transition>
      <Show
        when={saving()}
        fallback={
          <Show
            when={state().kind === "failed"}
            fallback={
              <Show
                when={savedAt()}
                fallback={
                  <FooterLine
                    text={t("PEOPLE_SAVE_OFFER_TITLE")}
                    detail={estimate()}
                    action={
                      <Button variant="neutral" size="sm" onClick={begin}>
                        {t("PEOPLE_SAVE_LABEL")}
                      </Button>
                    }
                  />
                }
              >
                {(at) => (
                  <FooterLine
                    text={t("PEOPLE_SAVED_STATUS", {
                      date: new Time(at(), "f").toString(),
                    })}
                    detail={changesText()}
                    tone="faint"
                    action={
                      <div class="shrink-0 flex items-center gap-1">
                        {stopButton()}
                        <Button variant="ghost" size="sm" onClick={begin}>
                          {t("PEOPLE_UPDATE_LABEL")}
                        </Button>
                      </div>
                    }
                  />
                )}
              </Show>
            }
          >
            <FooterLine
              text={t("PEOPLE_SAVE_FAILED_ERROR")}
              tone="negative"
              action={
                <div class="shrink-0 flex items-center gap-1">
                  <Show when={typeof savedAt() === "number"}>
                    {stopButton()}
                  </Show>
                  <Button variant="ghost" size="sm" onClick={begin}>
                    {t("PEOPLE_SAVE_RETRY_LABEL")}
                  </Button>
                </div>
              }
            />
          </Show>
        }
      >
        {(s) => (
          <>
            <FooterLine
              text={progress(s())}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => followerSave.cancel()}
                >
                  {t("UI_CANCEL_LABEL")}
                </Button>
              }
            />
            <Meter
              value={s().saved}
              max={s().total}
              label={progress(s())}
              tone="accent"
            />
          </>
        )}
      </Show>
    </>
  );
}
