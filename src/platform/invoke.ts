import { errorDetail, isAppError } from "../shared/error.ts";
import type { LogLevel } from "./logLevel.ts";

function detailOf(e: unknown): string {
  if (isAppError(e)) return errorDetail(e);
  return `unknown: ${e instanceof Error ? e.message : String(e)}`;
}

const EXPECTED: ReadonlySet<unknown> = new Set([
  "unreachable",
  "helix",
  "rateLimited",
]);

const isExpected = (e: unknown) => isAppError(e) && EXPECTED.has(e.kind);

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
    const log =
      failure === "warn" || isExpected(e) ? console.warn : console.error;
    log(`[cmd] ${command.name} failed: ${detailOf(e)} (${ms} ms)`);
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
