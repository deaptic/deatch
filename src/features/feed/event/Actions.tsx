import { ExternalLink, RotateCcw, Scale } from "lucide-solid";
import { Show } from "solid-js";
import * as browser from "../../../platform/browser.ts";
import { setChannelForm } from "../../navigation/index.ts";
import type { FeedEvent } from "../types.ts";
import { clipUrl } from "../../../shared/twitchUrl.ts";
import { t } from "../../../shared/i18n/index.ts";
import Toolbar from "../../../kit/Toolbar.tsx";
import ToolbarItem from "../../../kit/ToolbarItem.tsx";

export default function Actions(props: {
  item: FeedEvent;
  onResend?: (item: FeedEvent) => void;
}) {
  return (
    <Toolbar alwaysVisible>
      <Show when={props.onResend && props.item.unsent?.resent === false}>
        <ToolbarItem
          title={t("FEED_RESEND_LABEL")}
          onClick={() => props.onResend?.(props.item)}
        >
          <RotateCcw />
        </ToolbarItem>
      </Show>
      <Show when={props.item.clip}>
        {(clip) => (
          <ToolbarItem
            title={t("FEED_VIEW_CLIP_LABEL")}
            tone="positive"
            onClick={() => browser.open(clipUrl(clip().id))}
          >
            <ExternalLink />
          </ToolbarItem>
        )}
      </Show>
      <Show when={props.item.unban_request}>
        <ToolbarItem
          title={t("HEADER_REVIEW_LABEL")}
          onClick={() => setChannelForm("unbans")}
        >
          <Scale />
        </ToolbarItem>
      </Show>
    </Toolbar>
  );
}
