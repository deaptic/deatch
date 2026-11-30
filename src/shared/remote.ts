import type { RemoteSwitch } from "./types/index.ts";

export const REMOTE_SWITCHES = [
  "sevenTv",
  "betterTtv",
  "frankerFaceZ",
  "errorReports",
  "usageStats",
] as const satisfies readonly RemoteSwitch[];

export const MAX_NOTICE = 300;
export const MAX_NOTICE_ID = 64;
export const DEVELOPER_ID = "52679773";
