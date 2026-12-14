import type { MetricName } from "../../../src/shared/usage.ts";
import {
  busiestHours,
  cell,
  keysOf,
  numberOf,
  type Row,
  table,
  valueOf,
  versus,
} from "./format.ts";
import { dayPeriod, type Period, weekdayOf } from "./periods.ts";
import type { Results, StatsReport } from "./report.ts";
import { average, from, hours, listOf, total, userDays } from "./sql.ts";

const HEALTH = [
  "engagement.active_minutes",
  "app.crashed",
  "app.errors",
] as const satisfies readonly MetricName[];

const COMMANDS_SHOWN = 10;

const byLabel = (period: Period, metric: MetricName) =>
  `SELECT blob2 AS label, SUM(_sample_interval) AS count ${from(period)} blob1 = '${metric}' GROUP BY label ORDER BY count DESC`;

const queries = (period: Period) => ({
  users: userDays(period),
  minutes: average(period, "engagement.active_minutes"),
  streamers: total(period, "stream.went_live"),
  hours: hours(period),
  unreachable: byLabel(period, "app.unreachable"),
  refused: byLabel(period, "app.refused"),
  versions: `SELECT blob5 AS version, blob1 AS metric, SUM(_sample_interval) AS pings, SUM(_sample_interval * double1) AS total ${from(period)} blob1 IN (${listOf(HEALTH)}) GROUP BY version, metric`,
});

type Key = keyof ReturnType<typeof queries>;

function versionRows(rows: Row[]): Row[] {
  return keysOf(rows, "version")
    .map((version) => ({
      version,
      users: cell(
        rows,
        { version, metric: "engagement.active_minutes" },
        "pings",
      ),
      crashed: cell(rows, { version, metric: "app.crashed" }, "total"),
      errors: cell(rows, { version, metric: "app.errors" }, "total"),
    }))
    .sort((a, b) => b.users - a.users);
}

function byCommand(rows: Row[], before: Row[] | null): string {
  if (rows.length === 0) return "none";
  const usersBefore = (label: unknown) =>
    numberOf(before?.find((row) => row.label === label)?.count);
  return rows
    .slice(0, COMMANDS_SHOWN)
    .map((row) => {
      const users = numberOf(row.count);
      const change = versus(users, before ? usersBefore(row.label) : null);
      return `${row.label} ${users} users${change}`;
    })
    .join(" · ");
}

function text(
  current: Results<Key>,
  previous: Results<Key>,
  period: Period,
): string {
  const had = valueOf(previous.users) > 0;
  const change = (now: number, before: number) =>
    versus(now, had ? before : null);
  const users = valueOf(current.users);
  const minutes = Math.round(valueOf(current.minutes));
  const streamers = valueOf(current.streamers);
  const weekday = weekdayOf(period.first);
  return [
    `${weekday} ${period.first}, change from the ${weekday} before in brackets`,
    "",
    `Users            ${users}${change(users, valueOf(previous.users))}`,
    `Minutes          ${minutes} per user${change(minutes, Math.round(valueOf(previous.minutes)))}`,
    `Streamers        ${streamers}${change(streamers, valueOf(previous.streamers))}`,
    `Busiest hours    ${busiestHours(current.hours)}`,
    `Couldn't reach   ${byCommand(current.unreachable, had ? previous.unreachable : null)}`,
    `Twitch refused   ${byCommand(current.refused, had ? previous.refused : null)}`,
    "",
    "By version (users · crashed · errors)",
    ...table(versionRows(current.versions), [
      "version",
      "users",
      "crashed",
      "errors",
    ]),
  ].join("\n");
}

export const daily: StatsReport<Key> = {
  periods: (now) => ({ current: dayPeriod(now), previous: dayPeriod(now, 1) }),
  queries,
  text,
};
