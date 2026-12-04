import { writeLog } from "../../platform/log.ts";
import type { LogLevel } from "../../platform/logLevel.ts";
import {
  formatLog,
  isMissedCallback,
  isReloadNotice,
  unreachableCommand,
} from "./formatLog.ts";
import * as orphanListeners from "../orphanListeners.ts";
import { usage } from "../../features/usage/index.ts";

export function start(): () => void {
  const original = { warn: console.warn, error: console.error };

  const countErrors = (level: LogLevel) => {
    if (level === "error") usage.noteError();
  };

  const forward = (level: LogLevel, args: unknown[]) => {
    countErrors(level);
    return writeLog(level, formatLog(args)).catch((e) =>
      original.error("log forwarding failed", e),
    );
  };

  const onError = (event: ErrorEvent) => {
    void forward("error", ["uncaught", event.error ?? event.message]);
  };
  const onRejection = (event: PromiseRejectionEvent) => {
    void forward("error", ["unhandled rejection", event.reason]);
  };

  console.warn = (...args: unknown[]) => {
    original.warn(...args);
    if (isMissedCallback(args)) orphanListeners.sweepSoon();
    const command = unreachableCommand(args);
    if (command) usage.markLabeled("app.unreachable", command);
    if (!isReloadNotice(args)) void forward("warn", args);
  };
  console.error = (...args: unknown[]) => {
    original.error(...args);
    void forward("error", args);
  };
  globalThis.addEventListener("error", onError);
  globalThis.addEventListener("unhandledrejection", onRejection);

  return () => {
    console.warn = original.warn;
    console.error = original.error;
    globalThis.removeEventListener("error", onError);
    globalThis.removeEventListener("unhandledrejection", onRejection);
  };
}
