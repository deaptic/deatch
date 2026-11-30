import { Info, X } from "lucide-solid";
import { Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import Banner from "../../kit/Banner.tsx";
import IconButton from "../../kit/IconButton.tsx";
import Surface from "../../kit/Surface.tsx";
import Text from "../../kit/Text.tsx";
import { dismissNotice, notice } from "./store.ts";

export function NoticeStrip(props: { text: string; onDismiss: () => void }) {
  return (
    <Surface edge="bottom" class="shrink-0">
      <Banner
        icon={<Info />}
        title={t("NOTICE_TITLE")}
        actions={
          <IconButton
            label={t("NOTICE_DISMISS_LABEL")}
            tip={false}
            size="sm"
            onClick={props.onDismiss}
          >
            <X class="size-4" />
          </IconButton>
        }
      >
        <Text size="sm" class="whitespace-pre-line">
          {props.text}
        </Text>
      </Banner>
    </Surface>
  );
}

export default function NoticeBanner() {
  return (
    <Show when={notice()}>
      {(shown) => <NoticeStrip text={shown().en} onDismiss={dismissNotice} />}
    </Show>
  );
}
