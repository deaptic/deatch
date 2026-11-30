import { createEffect, createRoot } from "solid-js";
import { reportsSetEnabled } from "../../platform/remote.ts";
import { systemErrorReports } from "../preferences/index.ts";
import { loaded, remoteOff } from "../remote/index.ts";

export function start(): () => void {
  return createRoot((dispose) => {
    createEffect(() => {
      if (!loaded()) return;
      const enabled = systemErrorReports() && !remoteOff("errorReports");
      reportsSetEnabled({ enabled }).catch(() => {});
    });
    return dispose;
  });
}
