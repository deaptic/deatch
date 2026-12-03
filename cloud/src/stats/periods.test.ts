import { expect, test } from "vite-plus/test";
import {
  dayPeriod,
  daysOf,
  monthName,
  monthPeriod,
  weekdayOf,
  weekPeriod,
} from "./periods.ts";

const monday = new Date("2026-12-07T06:00:00Z");

test("the daily report covers the day before yesterday and the same weekday a week earlier", () => {
  expect(dayPeriod(monday)).toStrictEqual({
    first: "2026-12-05",
    last: "2026-12-05",
  });
  expect(dayPeriod(monday, 1).first).toBe("2026-11-28");
  expect(weekdayOf("2026-12-05")).toBe("Sat");
});

test("the weekly report, run on Tuesday, covers Monday to Sunday", () => {
  const tuesday = new Date("2026-12-08T06:05:00Z");
  expect(weekPeriod(tuesday)).toStrictEqual({
    first: "2026-11-30",
    last: "2026-12-06",
  });
  expect(weekPeriod(tuesday, 1)).toStrictEqual({
    first: "2026-11-23",
    last: "2026-11-29",
  });
  expect(daysOf(weekPeriod(tuesday)).map(weekdayOf)).toStrictEqual([
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
    "Sun",
  ]);
});

test("the monthly report covers the last calendar month, across the new year too", () => {
  const third = new Date("2026-12-03T06:10:00Z");
  expect(monthPeriod(third)).toStrictEqual({
    first: "2026-11-01",
    last: "2026-11-30",
  });
  expect(monthPeriod(third, 1)).toStrictEqual({
    first: "2026-10-01",
    last: "2026-10-31",
  });
  expect(monthPeriod(new Date("2027-01-03T06:10:00Z"))).toStrictEqual({
    first: "2026-12-01",
    last: "2026-12-31",
  });
  expect(monthName(monthPeriod(third))).toBe("November 2026");
});
