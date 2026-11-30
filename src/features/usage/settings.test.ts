import { expect, test } from "vite-plus/test";
import { changedSettings } from "./settings.ts";

const defaults = {
  feed: { density: "compact", showTimestamp: false },
  system: { autostart: true },
  keywords: [],
  nicknames: {},
};

test("only settings changed from default are reported, never typed text", () => {
  const current = {
    feed: { density: "comfortable", showTimestamp: false },
    system: { autostart: false },
    keywords: ["secret word", "other"],
    nicknames: { "123": "Bestie" },
  };
  expect(changedSettings(current, defaults)).toStrictEqual({
    "feed.density": "comfortable",
    "system.autostart": "false",
    keywords: "changed:2",
    nicknames: "changed:1",
  });
  expect(changedSettings(defaults, defaults)).toStrictEqual({});
});

test("odd text values are reported only as changed", () => {
  expect(
    changedSettings({ name: "has spaces & stuff" }, { name: "x" }),
  ).toStrictEqual({
    name: "changed",
  });
});
