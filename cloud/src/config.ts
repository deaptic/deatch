import { z } from "zod";
import {
  MAX_NOTICE,
  MAX_NOTICE_ID,
  REMOTE_SWITCHES,
} from "../../src/shared/remote.ts";
import { text } from "./schema.ts";

export const ConfigSchema = z.object({
  off: z.array(z.enum(REMOTE_SWITCHES)).transform((off) => [...new Set(off)]),
  notice: z
    .object({ id: text(MAX_NOTICE_ID), en: text(MAX_NOTICE) })
    .nullish()
    .transform((notice) => notice ?? null),
  update: z.object({ paused: z.boolean() }),
});

export type Config = z.infer<typeof ConfigSchema>;

export function describeConfig(config: Config): string {
  const updates = config.update.paused ? "paused" : "on";
  return [
    "Remote settings changed",
    `Updates: ${updates}`,
    `Switched off: ${config.off.length ? config.off.join(", ") : "nothing"}`,
    `Notice: ${config.notice ? config.notice.en : "none"}`,
  ].join("\n");
}
