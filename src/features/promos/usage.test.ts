import { expect, test } from "vite-plus/test";
import { restOver, usedForDays } from "./usage.ts";

test("counts full days since first use, and never an unknown start", () => {
  const now = Date.parse("2026-12-08T12:00:00Z");
  expect(usedForDays("2026-12-01T12:00:00Z", now, 7)).toBe(true);
  expect(usedForDays("2026-12-02T12:00:00Z", now, 7)).toBe(false);
  expect(usedForDays("", now, 7)).toBe(false);
});

test("a promo waits out the rest after the last one, but not the very first", () => {
  const now = Date.parse("2026-12-08T12:00:00Z");
  expect(restOver("", now, 3)).toBe(true);
  expect(restOver("2026-12-05T12:00:00Z", now, 3)).toBe(true);
  expect(restOver("2026-12-06T12:00:00Z", now, 3)).toBe(false);
});
