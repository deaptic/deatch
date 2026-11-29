import { listenApp, unlistenAll } from "../../platform/listen.ts";
import { setUser } from "../users/index.ts";
import { setAuthError, setDeviceCode, setWaiting } from "./auth.ts";
import { errorMessage } from "../../shared/error.ts";
import { users } from "../users/index.ts";
import { t } from "../../shared/i18n/index.ts";

export function start(): () => void {
  return unlistenAll([
    listenApp("authSucceeded", (user) => {
      setWaiting(false);
      setDeviceCode(null);
      setAuthError(null);
      setUser(user);
      users.set([user]);
    }),
    listenApp("authFailed", (error) => {
      setWaiting(false);
      setDeviceCode(null);
      setAuthError(errorMessage(error));
    }),
    listenApp("sessionEnded", () => {
      setUser(null);
      setAuthError(t("LOGIN_SIGNED_OUT_ERROR"));
    }),
  ]);
}
