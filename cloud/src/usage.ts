import { z } from "zod";
import {
  MAX_LABELS,
  MAX_NUMBER,
  METRIC_LABEL,
  METRIC_TEXT,
  METRIC_TYPES,
  METRICS,
  type MetricType,
  TWITCH_STATUSES,
} from "../../src/shared/usage.ts";
import { text } from "./schema.ts";

export type DataPoint = {
  blobs: string[];
  doubles: number[];
  indexes: string[];
};

type Row = { metric: string; label: string; text: string; number: number };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_COUNT = 99;

const Group = z.record(z.string(), z.unknown());
const Amount = z
  .number()
  .transform((value) => Math.min(Math.max(value, 0), MAX_NUMBER));
const Flag = z.boolean().transform((on) => (on ? 1 : 0));
const Text = z.string().regex(METRIC_TEXT);

const declared = (name: string, type: MetricType) =>
  Object.hasOwn(METRICS, name) &&
  METRICS[name as keyof typeof METRICS].type === type;

function labeledRows(type: MetricType, metric: string, value: unknown): Row[] {
  return Object.entries(Group.safeParse(value).data ?? {})
    .filter(([label]) => METRIC_LABEL.test(label))
    .slice(0, MAX_LABELS)
    .flatMap(([label, item]): Row[] => {
      if (type === "labeled_counter" || type === "labeled_quantity") {
        const number = Amount.safeParse(item).data;
        return number === undefined
          ? []
          : [{ metric, label, text: "", number }];
      }
      const text = Text.safeParse(item).data;
      return text === undefined ? [] : [{ metric, label, text, number: 1 }];
    });
}

function rowsOf(type: MetricType, group: unknown): Row[] {
  return Object.entries(Group.safeParse(group).data ?? {})
    .filter(([name]) => declared(name, type))
    .flatMap(([metric, value]): Row[] => {
      if (type === "boolean" || type === "counter" || type === "quantity") {
        const number = (type === "boolean" ? Flag : Amount).safeParse(
          value,
        ).data;
        return number === undefined
          ? []
          : [{ metric, label: "", text: "", number }];
      }
      return labeledRows(type, metric, value);
    });
}

export const UsageSchema = z
  .object({
    ping: z.object({ day: z.string().regex(DAY) }),
    client: z.object({
      app_version: text(32),
      windows: text(100),
      language: text(16),
      twitch_status: z.enum([...TWITCH_STATUSES, "unknown"]).catch("unknown"),
      months_since_install: z
        .number()
        .int()
        .nonnegative()
        .transform((months) => String(Math.min(months, MAX_COUNT)))
        .catch("unknown"),
    }),
    metrics: Group,
  })
  .transform(({ ping, client, metrics }) => ({
    client: [
      ping.day,
      client.app_version,
      client.windows,
      client.language,
      client.twitch_status,
      client.months_since_install,
    ],
    rows: METRIC_TYPES.flatMap((type) => rowsOf(type, metrics[type])),
  }));

export type Usage = z.output<typeof UsageSchema>;

export const dataPoints = (usage: Usage): DataPoint[] =>
  usage.rows.map((row) => ({
    blobs: [row.metric, row.label, row.text, ...usage.client],
    doubles: [row.number],
    indexes: [row.label ? `${row.metric}:${row.label}` : row.metric],
  }));
