export type Period = { first: string; last: string };

const DAY_MS = 24 * 60 * 60 * 1000;
const SETTLE_DAYS = 2;
const WEEK_DAYS = 7;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const isoDay = (time: number): string =>
  new Date(time).toISOString().slice(0, 10);

const dayBefore = (days: number, now: Date): string =>
  isoDay(now.getTime() - days * DAY_MS);

export const weekdayOf = (day: string): string =>
  WEEKDAYS[new Date(day).getUTCDay()]!;

export const daysOf = (period: Period): string[] =>
  Array.from(
    {
      length: (Date.parse(period.last) - Date.parse(period.first)) / DAY_MS + 1,
    },
    (_, i) => isoDay(Date.parse(period.first) + i * DAY_MS),
  );

export function dayPeriod(now: Date, weeksBack = 0): Period {
  const day = dayBefore(SETTLE_DAYS + WEEK_DAYS * weeksBack, now);
  return { first: day, last: day };
}

export const weekPeriod = (now: Date, weeksBack = 0): Period => ({
  first: dayBefore(SETTLE_DAYS + WEEK_DAYS * (weeksBack + 1) - 1, now),
  last: dayBefore(SETTLE_DAYS + WEEK_DAYS * weeksBack, now),
});

export function monthPeriod(now: Date, monthsBack = 0): Period {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() - 1 - monthsBack;
  return {
    first: isoDay(Date.UTC(year, month, 1)),
    last: isoDay(Date.UTC(year, month + 1, 0)),
  };
}

export const monthName = (period: Period): string =>
  new Date(period.first).toLocaleString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
