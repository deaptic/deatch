import { createSignal } from "solid-js";
import type { FeedbackKind } from "../../shared/types/index.ts";
import { t } from "../../shared/i18n/index.ts";

export type Draft = { kind: FeedbackKind; message: string };

const [draft, setDraft] = createSignal<Draft | null>(null);
export { draft };

export function open(start: Draft = { kind: "bug", message: "" }): void {
  setDraft(start);
}

export function close(): void {
  setDraft(null);
}

const MAX_ERROR = 500;

export function reportError(error: string): void {
  open({
    kind: "bug",
    message: t("FEEDBACK_ERROR_VALUE", { error: error.slice(0, MAX_ERROR) }),
  });
}
