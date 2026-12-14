import { expect, test } from "vite-plus/test";
import { updatesPaused } from "./update.ts";

test("updates flow unless the config pauses them", () => {
  expect(updatesPaused('{"off":[]}')).toBe(false);
  expect(updatesPaused('{"update":{"paused":false}}')).toBe(false);
  expect(updatesPaused('{"update":{"paused":true}}')).toBe(true);
  expect(updatesPaused("{broken")).toBe(false);
});
