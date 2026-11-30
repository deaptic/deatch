import { createSignal } from "solid-js";
import type { FeedbackKind } from "../../shared/types/index.ts";

export type Draft = { kind: FeedbackKind; message: string };

const [draft, setDraft] = createSignal<Draft | null>(null);
export { draft };

export function open(start: Draft = { kind: "bug", message: "" }): void {
  setDraft(start);
}

export function close(): void {
  setDraft(null);
}
