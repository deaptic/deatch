// @vitest-environment happy-dom
import { expect, test } from "vite-plus/test";
import { firstUsedAt, handledAt, markHandled, reset, start } from "./timing.ts";
import { usedForDays, restOver } from "./usage.ts";
import { dismissPromo } from "../preferences/index.ts";

test("reset lets every promo show again right away", () => {
  start();
  markHandled();
  const now = Date.now();
  expect(restOver(handledAt(), now, 3)).toBe(false);
  expect(reset()).toBe(0);
  expect(restOver(handledAt(), now, 3)).toBe(true);
  expect(usedForDays(firstUsedAt(), now, 7)).toBe(true);
});

test("reset says how many dismissed promos came back", () => {
  start();
  dismissPromo("feedback");
  expect(reset()).toBe(1);
  expect(reset()).toBe(0);
});
