import { isAppError } from "../shared/error.ts";
import type { LogLevel } from "./logLevel.ts";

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
    log(`[cmd] ${command.name} failed: ${kind}`, { error: e, ms });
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
