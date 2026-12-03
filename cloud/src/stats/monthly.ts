import { numberOf, shares, table, tenth, valueOf, versus } from "./format.ts";
import { daysOf, monthName, monthPeriod, type Period } from "./periods.ts";
import type { Results, StatsReport } from "./report.ts";
import { average, from, people, split } from "./sql.ts";

const TOP_ROWS = 10;
const TOP_SHARES = 4;

const queries = (period: Period) => ({
  people: people(period, "engagement.days_used_28d"),
  usersPerDay: `SELECT SUM(_sample_interval) / ${daysOf(period).length} AS value ${from(period)} blob1 = 'engagement.active_minutes'`,
  newInstalls: `SELECT SUM(_sample_interval) AS value ${from(period)} blob1 = 'onboarding.first_use_day' AND blob2 = 'app.started' AND double1 < 1`,
  stickiness: average(period, "engagement.days_used_28d"),
  status: split(period, "blob8"),
  languages: split(period, "blob7"),
  windows: split(period, "blob6"),
  age: split(period, "blob9"),
  firstUse: `SELECT blob2 AS feature, SUM(_sample_interval) AS installs, SUM(_sample_interval * double1) / SUM(_sample_interval) AS days ${from(period)} blob1 = 'onboarding.first_use_day' AND blob9 = '0' GROUP BY feature ORDER BY installs DESC LIMIT ${TOP_ROWS}`,
});

type Key = keyof ReturnType<typeof queries>;

type Headline = {
  people: number;
  newInstalls: number;
  usersPerDay: number;
  stickiness: number;
};

function headline(results: Results<Key>): Headline {
  return {
    people: Math.round(valueOf(results.people)),
    newInstalls: valueOf(results.newInstalls),
    usersPerDay: tenth(valueOf(results.usersPerDay)),
    stickiness: tenth(valueOf(results.stickiness)),
  };
}

function text(
  current: Results<Key>,
  previous: Results<Key>,
  period: Period,
): string {
  const now = headline(current);
  const before = valueOf(previous.usersPerDay) > 0 ? headline(previous) : null;
  const change = (key: keyof Headline) =>
    versus(now[key], before?.[key] ?? null);
  return [
    `${monthName(period)}, change from the month before in brackets`,
    "Shares count days used, not people.",
    "",
    `People           about ${now.people}${change("people")}`,
    `New installs     ${now.newInstalls}${change("newInstalls")}`,
    `Users a day      ${now.usersPerDay} on average${change("usersPerDay")}`,
    `Days used of 28  ${now.stickiness} on average${change("stickiness")}`,
    `Twitch status    ${shares(current.status)}`,
    `Languages        ${shares(current.languages, TOP_SHARES)}`,
    `Windows          ${shares(current.windows, TOP_SHARES)}`,
    `Install age      ${shares(
      current.age.map((row) => ({ ...row, label: `${row.label} mo` })),
      TOP_SHARES,
    )}`,
    "",
    "First use by new installs (installs · days after install)",
    ...table(
      current.firstUse.map((row) => ({
        ...row,
        days: tenth(numberOf(row.days)),
      })),
      ["feature", "installs", "days"],
    ),
  ].join("\n");
}

export const monthly: StatsReport<Key> = {
  periods: (now) => ({
    current: monthPeriod(now),
    previous: monthPeriod(now, 1),
  }),
  queries,
  text,
};
