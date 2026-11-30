import {
  MAX_NOTICE,
  MAX_NOTICE_ID,
  REMOTE_SWITCHES,
} from "../../src/shared/remote.ts";
import type { RemoteSwitch } from "../../src/shared/types/index.ts";

export type Config = {
  off: RemoteSwitch[];
  notice: { id: string; en: string } | null;
  update: { paused: boolean };
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isSwitch = (value: unknown): value is RemoteSwitch =>
  REMOTE_SWITCHES.some((name) => name === value);

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

function noticeOf(value: unknown): Config["notice"] | undefined {
  if (value === null || value === undefined) return null;
  if (!isObject(value)) return undefined;
  const id = text(value.id, MAX_NOTICE_ID);
  const en = text(value.en, MAX_NOTICE);
  return id && en ? { id, en } : undefined;
}

export function parseConfig(body: unknown): Config | null {
  if (!isObject(body) || !Array.isArray(body.off) || !isObject(body.update)) {
    return null;
  }
  if (!body.off.every(isSwitch)) return null;
  const { paused } = body.update;
  if (typeof paused !== "boolean") return null;
  const notice = noticeOf(body.notice);
  if (notice === undefined) return null;
  return {
    off: [...new Set(body.off)],
    notice,
    update: { paused },
  };
}

export function describeConfig(config: Config): string {
  const updates = config.update.paused ? "paused" : "on";
  return [
    "Remote settings changed",
    `Updates: ${updates}`,
    `Switched off: ${config.off.length ? config.off.join(", ") : "nothing"}`,
    `Notice: ${config.notice ? config.notice.en : "none"}`,
  ].join("\n");
}
