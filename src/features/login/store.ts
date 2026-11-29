import { setUser, user as signedIn } from "../users/index.ts";
import { users } from "../users/index.ts";
import { feedLog } from "../feed/index.ts";
import {
  setAuthChecked,
  setDeviceCode,
  setRestoreFailure,
  setWaiting,
  setAuthError,
} from "./auth.ts";
import { errorMessage, isAppError } from "../../shared/error.ts";
import { createBackoff } from "../../shared/backoff.ts";
import {
  cancelLogin,
  getDeviceCode,
  restoreSession,
  revokeSession,
} from "../../platform/twitch/auth.ts";

const RESTORE_RETRY_MIN_MS = 2_000;
const RESTORE_RETRY_MAX_MS = 60_000;

const restoreRetry = createBackoff(RESTORE_RETRY_MIN_MS, RESTORE_RETRY_MAX_MS);

export function start(): () => void {
  void restore();
  return () => restoreRetry.reset();
}

export async function login(): Promise<void> {
  restoreRetry.reset();
  setRestoreFailure(null);
  setAuthError(null);
  setDeviceCode(null);
  setWaiting(true);
  try {
    setDeviceCode(await getDeviceCode());
  } catch (e) {
    setWaiting(false);
    setAuthError(errorMessage(e));
  }
}

export function abort(): void {
  setWaiting(false);
  setDeviceCode(null);
  cancelLogin().catch(() => {});
}

export async function logout(): Promise<void> {
  await feedLog.flush();
  await revokeSession().catch(() => {});
  setUser(null);
}

async function restore(): Promise<void> {
  if (signedIn()) return;
  try {
    const user = await restoreSession();
    setRestoreFailure(null);
    if (user) {
      setUser(user);
      users.set([user]);
    }
  } catch (e) {
    if (isAppError(e) && e.kind === "missingScope") {
      setRestoreFailure("missingScope");
    } else {
      setRestoreFailure("unreachable");
      restoreRetry.schedule(() => void restore());
    }
  }
  setAuthChecked(true);
}
