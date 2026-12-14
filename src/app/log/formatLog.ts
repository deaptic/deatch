import { errorDetail, isAppError } from "../../shared/error.ts";

export function formatLog(args: unknown[]): string {
  return args.map(formatValue).join(" ");
}

function formatValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (isAppError(value)) return errorDetail(value);
  if (value instanceof Error) {
    return value.stack ?? `${value.name}: ${value.message}`;
  }
  if (value === undefined || typeof value === "function") return String(value);
  try {
    return JSON.stringify(value, logReplacer());
  } catch {
    return `[unserializable ${typeName(value)}]`;
  }
}

function logReplacer() {
  const ancestors: unknown[] = [];
  return function (this: unknown, _key: string, value: unknown): unknown {
    if (typeof value === "bigint") return `${value}n`;
    if (value instanceof Error) {
      return { name: value.name, message: value.message };
    }
    if (typeof value !== "object" || value === null) return value;
    while (ancestors.length > 0 && ancestors.at(-1) !== this) ancestors.pop();
    if (ancestors.includes(value)) return "[Circular]";
    ancestors.push(value);
    return value;
  };
}

function typeName(value: unknown): string {
  if (value === null || typeof value !== "object") return typeof value;
  const constructor: unknown = value.constructor;
  return typeof constructor === "function" ? constructor.name : "Object";
}

const RELOAD_NOTICES = ["IPC custom protocol failed"];

export const isReloadNotice = (args: unknown[]): boolean => {
  const first = args[0];
  return (
    typeof first === "string" &&
    RELOAD_NOTICES.some((notice) => first.startsWith(notice))
  );
};

const MISSED_CALLBACK = "[TAURI] Couldn't find callback id";

export const isMissedCallback = (args: unknown[]): boolean =>
  typeof args[0] === "string" && args[0].startsWith(MISSED_CALLBACK);

const FAILURE = /^\[cmd\] (\w+) failed: (\w+)(?: (\d{3}))?:/;

export type CommandFailure = {
  command: string;
  kind: string;
  status: string | null;
};

export function commandFailure(args: unknown[]): CommandFailure | null {
  if (typeof args[0] !== "string") return null;
  const match = FAILURE.exec(args[0]);
  if (!match) return null;
  const [, command = "", kind = "", status] = match;
  return { command, kind, status: status ?? null };
}
