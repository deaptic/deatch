import { expect, test } from "vite-plus/test";
import { appConnected } from "./host.ts";

test("only the app's own up or down message changes whether it counts as running", () => {
  expect(appConnected({ type: "app", connected: true })).toBe(true);
  expect(appConnected({ type: "app", connected: false })).toBe(false);
  expect(appConnected({ type: "app" })).toBe(false);
  expect(appConnected({ type: "get_state" })).toBeNull();
  expect(appConnected("nonsense")).toBeNull();
});
