import { createSignal } from "solid-js";
import type { DcfAuthResponse } from "../../shared/types/index.ts";

export const [waiting, setWaiting] = createSignal(false);
export const [deviceCode, setDeviceCode] = createSignal<DcfAuthResponse | null>(
  null,
);
export const [authChecked, setAuthChecked] = createSignal(false);

export type RestoreFailure = "missingScope" | "unreachable";
export const [restoreFailure, setRestoreFailure] =
  createSignal<RestoreFailure | null>(null);
export const [authError, setAuthError] = createSignal<string | null>(null);
