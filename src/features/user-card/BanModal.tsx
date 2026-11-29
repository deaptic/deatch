import type { BannedUser } from "../../shared/types/index.ts";
import { createSignal, For, onMount, Show } from "solid-js";
import { getBan } from "../../platform/twitch/moderation.ts";
import * as bans from "./bans.ts";
import { type BanChoice, secondsFor } from "./banDurations.ts";
import { formatDuration } from "../../shared/format/duration.ts";
import { Time } from "../../shared/time.ts";
import Callout from "../../kit/Callout.tsx";
import FormDialog from "../../kit/FormDialog.tsx";
import { submitOnEnter } from "../../kit/submitOnEnter.ts";
import { autofocus } from "../../shared/solid/focus.ts";
import Textarea from "../../kit/Textarea.tsx";
import BanChoiceStrip from "./ui/BanChoiceStrip.tsx";
import { hasPermission } from "../permissions/index.ts";
import {
  moderationQuickTimeout,
  moderationReasons,
} from "../preferences/index.ts";
import Chip from "../../kit/Chip.tsx";
import { t, tRich } from "../../shared/i18n/index.ts";
import Text from "../../kit/Text.tsx";

type Props = {
  userId: string;
  userName: string;
  broadcasterId: string;
  onClose: () => void;
};

type BanStatus =
  | { kind: "loading" }
  | { kind: "clear" }
  | { kind: "banned"; ban: BannedUser };

export default function BanModal(props: Props) {
  const [choice, setChoice] = createSignal<BanChoice>(moderationQuickTimeout());
  const [reason, setReason] = createSignal("");
  const [status, setStatus] = createSignal<BanStatus>({ kind: "loading" });
  const ban = () => {
    const s = status();
    return s.kind === "banned" ? s.ban : null;
  };

  const confirmLabel = () => {
    const picked = choice();
    if (picked === "unban") return t("BAN_UNBAN_LABEL");
    const seconds = secondsFor(picked);
    return seconds === null
      ? t("BAN_BAN_LABEL")
      : t("BAN_TIME_OUT_LABEL", { duration: formatDuration(seconds) });
  };

  onMount(() => {
    if (!hasPermission(props.broadcasterId, "viewBans")) {
      setStatus({ kind: "clear" });
      return;
    }
    getBan({ broadcasterId: props.broadcasterId, userId: props.userId })
      .then((info) => {
        setStatus(info ? { kind: "banned", ban: info } : { kind: "clear" });
        if (info) setChoice("unban");
      })
      .catch(() => setStatus({ kind: "clear" }));
  });

  return (
    <FormDialog
      title={t("BAN_TITLE", { name: props.userName })}
      submitLabel={confirmLabel()}
      submitVariant={choice() === "unban" ? "accent" : "negative"}
      canSubmit={status().kind !== "loading"}
      onSubmit={() =>
        bans.apply(
          { broadcasterId: props.broadcasterId, userId: props.userId },
          choice(),
          reason(),
        )
      }
      onClose={props.onClose}
    >
      <Show when={ban()}>
        {(info) => (
          <Callout tone="negative">
            <Text tone="primary">
              {tRich("BAN_ISSUED_BY_STATUS", {
                status: info().expiresAt ? "timeout" : "ban",
                moderator: info().moderator.displayName,
                name: (chunks) => <Text bold>{chunks}</Text>,
              })}
            </Text>
            <Show when={info().reason}>
              {(reason) => (
                <Text tone="soft">
                  {t("BAN_REASON_STATUS", { reason: reason() })}
                </Text>
              )}
            </Show>
            <Show when={info().expiresAt}>
              {(expiresAt) => (
                <Text tone="soft">
                  {t("BAN_EXPIRES_STATUS", {
                    date: new Time(expiresAt(), "f").toString(),
                  })}
                </Text>
              )}
            </Show>
          </Callout>
        )}
      </Show>

      <BanChoiceStrip value={choice()} onChange={setChoice} />

      <Show when={choice() !== "unban" && moderationReasons().length > 0}>
        <div class="flex flex-wrap gap-1.5">
          <For each={moderationReasons()}>
            {(saved) => (
              <Chip
                label={saved}
                selected={reason() === saved}
                onClick={() => setReason(saved)}
              />
            )}
          </For>
        </div>
      </Show>

      <Textarea
        placeholder={t("BAN_REASON_PLACEHOLDER")}
        value={reason()}
        disabled={choice() === "unban"}
        onInput={(e) => setReason(e.currentTarget.value)}
        onKeyDown={submitOnEnter}
        ref={autofocus}
      />
    </FormDialog>
  );
}
