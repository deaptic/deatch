import { isAppError } from "../shared/error.ts";
import type { LogLevel } from "./logLevel.ts";

function detailOf(e: unknown): string {
  if (!isAppError(e)) return e instanceof Error ? e.message : String(e);
  if (!("message" in e)) return "";
  return typeof e.message === "string" ? e.message : e.message.scope;
}

export async function invokeCommand<A extends unknown[], T>(
  command: (...args: A) => Promise<T>,
  args: A,
  failure: LogLevel = "error",
): Promise<T> {
  const start = performance.now();
  try {
    return await command(...args);
  } catch (e) {
    const ms = Math.round(performance.now() - start);
    const kind = isAppError(e) ? e.kind : "unknown";
    const log = failure === "warn" ? console.warn : console.error;
    log(`[cmd] ${command.name} failed: ${kind}: ${detailOf(e)} (${ms} ms)`);
    throw e;
  }
}

export function wrapUnlisten(unlisten: () => unknown): () => void {
  const commands = {
    unlisten: async () => {
      await unlisten();
    },
  };
  return () => {
    invokeCommand(commands.unlisten, []).catch(() => {});
  };
}
