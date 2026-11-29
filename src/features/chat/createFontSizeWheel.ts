import { formatPx } from "../../shared/format/units.ts";
import { feedFontSize, stepFeedFontSize } from "../preferences/index.ts";
import * as status from "../../kit/status.ts";
import { t } from "../../shared/i18n/index.ts";

export function createFontSizeWheel() {
  function onWheel(e: WheelEvent) {
    if (!e.altKey || e.deltaY === 0) return;
    e.preventDefault();
    stepFeedFontSize(e.deltaY < 0 ? 1 : -1);
    status.show(
      t("WINDOW_TEXT_SIZE_STATUS", { value: formatPx(feedFontSize()) }),
    );
  }

  return { onWheel };
}
