import { daily } from "./daily.ts";
import { monthly } from "./monthly.ts";
import type { StatsReport } from "./report.ts";
import { weekly } from "./weekly.ts";

export { type Row, statsMessage } from "./format.ts";
export type { Results } from "./report.ts";

export const SCHEDULE: Record<string, StatsReport<string>> = {
  "0 6 * * *": daily,
  "5 6 * * TUE": weekly,
  "10 6 3 * *": monthly,
};
