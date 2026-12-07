import { METRICS, type MetricName } from "../../../src/shared/usage.ts";
import {
  busiestHours,
  cell,
  keysOf,
  numberOf,
  type Row,
  table,
  tenth,
  valueOf,
  versus,
} from "./format.ts";
import { daysOf, type Period, weekPeriod, weekdayOf } from "./periods.ts";
import type { Results, StatsReport } from "./report.ts";
import { average, from, hours, listOf, people, total } from "./sql.ts";

const TOP_ROWS = 10;

const COUNTERS = Object.entries(METRICS)
  .filter(([, metric]) => metric.type === "counter")
  .map(([name]) => name as MetricName);

const PROMO_METRICS = [
  "promo.shown",
  "promo.clicked",
  "promo.dismissed",
] as const satisfies readonly MetricName[];

const queries = (period: Period) => ({
  daily: `SELECT blob4 AS day, SUM(_sample_interval) AS users ${from(period)} blob1 = 'engagement.active_minutes' GROUP BY day ORDER BY day`,
  people: people(period, "engagement.days_used_7d"),
  minutes: average(period, "engagement.active_minutes"),
  streamers: total(period, "stream.went_live"),
  stickiness: average(period, "engagement.days_used_7d"),
  crashed: average(period, "app.crashed"),
  hours: hours(period),
  features: `SELECT blob1 AS metric, SUM(_sample_interval * double1) AS times ${from(period)} blob1 IN (${listOf(COUNTERS)}) AND double1 > 0 GROUP BY metric ORDER BY times DESC LIMIT ${TOP_ROWS}`,
  promos: `SELECT blob2 AS promo, blob1 AS metric, SUM(_sample_interval * double1) AS times ${from(period)} blob1 IN (${listOf(PROMO_METRICS)}) GROUP BY promo, metric`,
  settings: `SELECT blob2 AS setting, blob3 AS value, SUM(_sample_interval) AS people ${from(period)} blob1 = 'settings.changed' AND blob2 NOT LIKE 'promos.%' GROUP BY setting, value ORDER BY people DESC LIMIT ${TOP_ROWS}`,
});

type Key = keyof ReturnType<typeof queries>;

type Headline = {
  people: number;
  minutes: number;
  streamers: number;
  stickiness: number;
  crashed: number;
};

function headline(results: Results<Key>): Headline {
  const usedDays = Math.max(results.daily.length, 1);
  return {
    people: Math.round(valueOf(results.people)),
    minutes: Math.round(valueOf(results.minutes)),
    streamers: tenth(valueOf(results.streamers) / usedDays),
    stickiness: tenth(valueOf(results.stickiness)),
    crashed: Math.round(valueOf(results.crashed) * 100),
  };
}

function dailyUsers(period: Period, rows: Row[]): string {
  const users = new Map(rows.map((row) => [row.day, numberOf(row.users)]));
  return daysOf(period)
    .map((day) => `${weekdayOf(day)} ${users.get(day) ?? 0}`)
    .join(" · ");
}

function featureRows(results: Results<Key>): Row[] {
  const userDays = results.daily.reduce(
    (sum, row) => sum + numberOf(row.users),
    0,
  );
  return results.features.map((row) => {
    const times = numberOf(row.times);
    return {
      metric: String(row.metric),
      times,
      perUser: userDays ? tenth(times / userDays) : "-",
    };
  });
}

function promoRows(rows: Row[]): Row[] {
  return keysOf(rows, "promo").map((promo) => {
    const times = (metric: (typeof PROMO_METRICS)[number]) =>
      cell(rows, { promo, metric }, "times");
    const shown = times("promo.shown");
    const clicked = times("promo.clicked");
    return {
      promo,
      shown,
      clicked,
      dismissed: times("promo.dismissed"),
      rate: shown ? `${Math.round((clicked / shown) * 100)}%` : "-",
    };
  });
}

function text(
  current: Results<Key>,
  previous: Results<Key>,
  period: Period,
): string {
  const now = headline(current);
  const before = previous.daily.length > 0 ? headline(previous) : null;
  const change = (key: keyof Headline, unit = "") =>
    versus(now[key], before?.[key] ?? null, unit);
  return [
    `${period.first} to ${period.last}, change from the week before in brackets`,
    "",
    `People           about ${now.people}${change("people")}`,
    `Daily users      ${dailyUsers(period, current.daily)}`,
    `Minutes a day    ${now.minutes} per user${change("minutes")}`,
    `Streamers        ${now.streamers} a day on average${change("streamers")}`,
    `Days used of 7   ${now.stickiness} on average${change("stickiness")}`,
    `Busiest hours    ${busiestHours(current.hours)}`,
    `Crashed days     ${now.crashed}%${change("crashed", " pt")}`,
    "",
    "Feature use (times this week · per user a day)",
    ...table(featureRows(current), ["metric", "times", "perUser"]),
    "",
    "Promos (shown · clicked · dismissed · click rate)",
    ...table(promoRows(current.promos), [
      "promo",
      "shown",
      "clicked",
      "dismissed",
      "rate",
    ]),
    "",
    "Most changed settings (people)",
    ...table(
      current.settings.map((row) => ({
        ...row,
        setting: `${row.setting} = ${row.value}`,
      })),
      ["setting", "people"],
    ),
  ].join("\n");
}

export const weekly: StatsReport<Key> = {
  periods: (now) => ({
    current: weekPeriod(now),
    previous: weekPeriod(now, 1),
  }),
  queries,
  text,
};
