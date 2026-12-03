import type { MetricName } from "../../../src/shared/usage.ts";
import type { Period } from "./periods.ts";

const DATASET = "deatch_usage";

export const from = (period: Period) =>
  `FROM ${DATASET} WHERE blob4 >= '${period.first}' AND blob4 <= '${period.last}' AND`;

export const listOf = (metrics: readonly MetricName[]) =>
  metrics.map((metric) => `'${metric}'`).join(", ");

export const userDays = (period: Period) =>
  `SELECT SUM(_sample_interval) AS value ${from(period)} blob1 = 'engagement.active_minutes'`;

export const total = (period: Period, metric: MetricName) =>
  `SELECT SUM(_sample_interval * double1) AS value ${from(period)} blob1 = '${metric}'`;

export const average = (period: Period, metric: MetricName) =>
  `SELECT SUM(_sample_interval * double1) / SUM(_sample_interval) AS value ${from(period)} blob1 = '${metric}'`;

export const people = (
  period: Period,
  window: "engagement.days_used_7d" | "engagement.days_used_28d",
) =>
  `SELECT SUM(_sample_interval / double1) AS value ${from(period)} blob1 = '${window}' AND double1 > 0`;

export const split = (period: Period, blob: string) =>
  `SELECT ${blob} AS label, SUM(_sample_interval) AS count ${from(period)} blob1 = 'engagement.active_minutes' GROUP BY label ORDER BY count DESC`;

export const hours = (period: Period) =>
  `SELECT blob2 AS label, SUM(_sample_interval * double1) AS count ${from(period)} blob1 = 'engagement.active_hours' GROUP BY label ORDER BY count DESC`;
