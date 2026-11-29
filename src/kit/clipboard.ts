import * as status from "./status.ts";
import { t } from "../shared/i18n/index.ts";

export function write(text: string): Promise<boolean> {
  return navigator.clipboard.writeText(text).then(
    () => true,
    (e: unknown) => {
      console.warn("clipboard write failed", e);
      return false;
    },
  );
}

export function copy(text: string) {
  void write(text).then((ok) => {
    if (ok) status.show(t("UI_COPIED_STATUS"));
  });
}
