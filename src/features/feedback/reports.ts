import { createEffect, createRoot } from "solid-js";
import { reportsSetEnabled, reportsSetPage } from "../../platform/remote.ts";
import { activeView, settingsSection } from "../navigation/index.ts";
import { systemErrorReports } from "../preferences/index.ts";
import { loaded, remoteOff } from "../remote/index.ts";
import { pageOf } from "./page.ts";

export function start(): () => void {
  return createRoot((dispose) => {
    createEffect(() => {
      if (!loaded()) return;
      const enabled = systemErrorReports() && !remoteOff("errorReports");
      reportsSetEnabled({ enabled }).catch(() => {});
    });
    createEffect(() => {
      const page = pageOf(activeView(), settingsSection());
      reportsSetPage({ page }).catch(() => {});
    });
    return dispose;
  });
}
