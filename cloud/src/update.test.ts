import { expect, test } from "vite-plus/test";
import { offered, updateRule } from "./update.ts";

test("without a rule everyone gets the update", () => {
  const rule = updateRule({ off: [] });
  expect(rule).toStrictEqual({ paused: false, rollout: 100 });
  expect(offered(rule, "99")).toBe(true);
  expect(offered(rule, null)).toBe(true);
});

test("a rollout reaches only the lower buckets, unknown ones last", () => {
  const rule = updateRule({ update: { rollout: 10 } });
  expect(offered(rule, "0")).toBe(true);
  expect(offered(rule, "9")).toBe(true);
  expect(offered(rule, "10")).toBe(false);
  expect(offered(rule, "abc")).toBe(false);
  expect(offered(rule, "")).toBe(false);
});

test("a pause stops everyone", () => {
  const rule = updateRule({ update: { paused: true, rollout: 100 } });
  expect(offered(rule, "0")).toBe(false);
});
