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

export type DataPoint = {
  blobs: string[];
  doubles: number[];
  indexes: string[];
};

type Row = { metric: string; label: string; text: string; number: number };

export type Usage = { client: string[]; rows: Row[] };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_COUNT = 99;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

const numberOf = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(Math.max(value, 0), MAX_NUMBER)
    : null;

const declared = (name: string, type: MetricType) =>
  Object.hasOwn(METRICS, name) &&
  METRICS[name as keyof typeof METRICS].type === type;

function rowsOf(type: MetricType, group: unknown): Row[] {
  if (!isObject(group)) return [];
  return Object.entries(group)
    .filter(([name]) => declared(name, type))
    .flatMap(([metric, value]): Row[] => {
      if (type === "boolean") {
        return typeof value === "boolean"
          ? [{ metric, label: "", text: "", number: value ? 1 : 0 }]
          : [];
      }
      if (type === "counter" || type === "quantity") {
        const number = numberOf(value);
        return number === null ? [] : [{ metric, label: "", text: "", number }];
      }
      if (!isObject(value)) return [];
      return Object.entries(value)
        .filter(([label]) => METRIC_LABEL.test(label))
        .slice(0, MAX_LABELS)
        .flatMap(([label, item]): Row[] => {
          if (type === "labeled_counter" || type === "labeled_quantity") {
            const number = numberOf(item);
            return number === null ? [] : [{ metric, label, text: "", number }];
          }
          return typeof item === "string" && METRIC_TEXT.test(item)
            ? [{ metric, label, text: item, number: 1 }]
            : [];
        });
    });
}

export function parseUsage(body: unknown): Usage | null {
  if (!isObject(body) || !isObject(body.ping) || !isObject(body.client)) {
    return null;
  }
  const { ping, client } = body;
  const day =
    typeof ping.day === "string" && DAY.test(ping.day) ? ping.day : null;
  const appVersion = text(client.app_version, 32);
  const windows = text(client.windows, 100);
  const language = text(client.language, 16);
  if (!day || !appVersion || !windows || !language || !isObject(body.metrics)) {
    return null;
  }
  const metrics = body.metrics;
  const months = client.months_since_install;
  return {
    client: [
      day,
      appVersion,
      windows,
      language,
      TWITCH_STATUSES.find((s) => s === client.twitch_status) ?? "unknown",
      Number.isInteger(months) && (months as number) >= 0
        ? String(Math.min(months as number, MAX_COUNT))
        : "unknown",
    ],
    rows: METRIC_TYPES.flatMap((type) => rowsOf(type, metrics[type])),
  };
}

export const dataPoints = (usage: Usage): DataPoint[] =>
  usage.rows.map((row) => ({
    blobs: [row.metric, row.label, row.text, ...usage.client],
    doubles: [row.number],
    indexes: [row.label ? `${row.metric}:${row.label}` : row.metric],
  }));
