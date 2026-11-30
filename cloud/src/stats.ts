import { METRICS } from "../../src/shared/usage.ts";

export type Row = Record<string, string | number>;

const DATASET = "deatch_usage";
const DAY_MS = 24 * 60 * 60 * 1000;
const TOP_ROWS = 10;
const MAX_CONTENT = 1990;

const COUNTERS = Object.entries(METRICS)
  .filter(([, metric]) => metric.type === "counter")
  .map(([name]) => `'${name}'`)
  .join(", ");

export const sinceDay = (days: number, now: Date): string =>
  new Date(now.getTime() - days * DAY_MS).toISOString().slice(0, 10);

export function queries(since: string) {
  const from = `FROM ${DATASET} WHERE blob4 >= '${since}' AND`;
  const average = (metric: string) =>
    `SELECT SUM(_sample_interval * double1) / SUM(_sample_interval) AS value ${from} blob1 = '${metric}'`;
  const split = (blob: string) =>
    `SELECT ${blob} AS label, SUM(_sample_interval) AS count ${from} blob1 = 'engagement.active_minutes' GROUP BY label ORDER BY count DESC`;
  return {
    daily: `SELECT blob4 AS day, SUM(_sample_interval) AS users ${from} blob1 = 'engagement.active_minutes' GROUP BY day ORDER BY day`,
    streamers: `SELECT SUM(_sample_interval * double1) AS value ${from} blob1 = 'stream.went_live'`,
    stickiness: average("engagement.days_used_7d"),
    crashed: average("app.crashed"),
    status: split("blob8"),
    versions: split("blob5"),
    features: `SELECT blob1 AS metric, SUM(_sample_interval) AS days, SUM(_sample_interval * double1) AS times ${from} blob1 IN (${COUNTERS}) AND double1 > 0 GROUP BY metric ORDER BY times DESC LIMIT ${TOP_ROWS}`,
    settings: `SELECT blob2 AS setting, blob3 AS value, SUM(_sample_interval) AS people ${from} blob1 = 'settings.changed' GROUP BY setting, value ORDER BY people DESC LIMIT ${TOP_ROWS}`,
  };
}

export type Results = Record<keyof ReturnType<typeof queries>, Row[]>;

const numberOf = (value: unknown): number => Number(value) || 0;

const valueOf = (rows: Row[]): number => numberOf(rows[0]?.value);

const rounded = (value: number): string => String(Math.round(value * 10) / 10);

function shares(rows: Row[]): string {
  const total = rows.reduce((sum, row) => sum + numberOf(row.count), 0);
  if (total === 0) return "no data";
  return rows
    .map(
      (row) =>
        `${row.label} ${Math.round((numberOf(row.count) / total) * 100)}%`,
    )
    .join(" · ");
}

function table(rows: Row[], columns: string[]): string[] {
  if (rows.length === 0) return ["  no data"];
  const cells = rows.map((row) =>
    columns.map((column) => String(row[column] ?? "")),
  );
  const widths = columns.map((_, i) =>
    Math.max(...cells.map((row) => row[i]!.length)),
  );
  return cells.map(
    (row) => "  " + row.map((cell, i) => cell.padEnd(widths[i]!)).join("   "),
  );
}

export function report(results: Results, days: number, since: string): string {
  const dailyUsers = results.daily.map((row) => numberOf(row.users));
  const usedDays = Math.max(dailyUsers.length, 1);
  return [
    `Last ${days} days (since ${since})`,
    "",
    `Daily users      ${dailyUsers.length ? dailyUsers.join(" · ") : "no data"}`,
    `Streamers        ${rounded(valueOf(results.streamers) / usedDays)} a day on average`,
    `Days used of 7   ${rounded(valueOf(results.stickiness))} on average`,
    `Twitch status    ${shares(results.status)}`,
    `Versions         ${shares(results.versions)}`,
    `Crashed days     ${Math.round(valueOf(results.crashed) * 100)}%`,
    "",
    "Feature use (days used · times)",
    ...table(results.features, ["metric", "days", "times"]),
    "",
    "Most changed settings (people)",
    ...table(
      results.settings.map((row) => ({
        ...row,
        setting: `${row.setting} = ${row.value}`,
      })),
      ["setting", "people"],
    ),
  ].join("\n");
}

export function statsMessage(text: string) {
  const fence = "```";
  const room = MAX_CONTENT - fence.length * 2 - 2;
  return {
    content: `${fence}\n${text.slice(0, room)}\n${fence}`,
    allowed_mentions: { parse: [] },
  };
}
