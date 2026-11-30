import { createSignal } from "solid-js";
import * as storage from "../../platform/storage.ts";
import { STORAGE_KEYS } from "../../platform/storageKeys.ts";
import { promoDismissed, resetPromos } from "../preferences/index.ts";
import { PROMOS } from "../../shared/promos.ts";

const [firstUsedAt, setFirstUsedAt] = createSignal("");
const [handledAt, setHandledAt] = createSignal("");
export { firstUsedAt, handledAt };

export function markHandled(): void {
  const now = new Date().toISOString();
  storage.writeText(STORAGE_KEYS.promoHandledAt, now);
  setHandledAt(now);
}

export function reset(): number {
  const dismissed = PROMOS.filter(promoDismissed).length;
  resetPromos();
  const longAgo = new Date(0).toISOString();
  storage.writeText(STORAGE_KEYS.firstUsedAt, longAgo);
  storage.writeText(STORAGE_KEYS.promoHandledAt, "");
  setFirstUsedAt(longAgo);
  setHandledAt("");
  return dismissed;
}

export function start(): () => void {
  const saved = storage.readText(STORAGE_KEYS.firstUsedAt);
  const first = saved ?? new Date().toISOString();
  if (!saved) storage.writeText(STORAGE_KEYS.firstUsedAt, first);
  setFirstUsedAt(first);
  setHandledAt(storage.readText(STORAGE_KEYS.promoHandledAt) ?? "");
  return () => {};
}
