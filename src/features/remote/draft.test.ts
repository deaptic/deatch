import { expect, test } from "vite-plus/test";
import { configOf, draftOf } from "./draft.ts";
import type { RemoteConfig } from "../../shared/types/index.ts";

const current: RemoteConfig = {
  off: [],
  notice: { id: "old", en: "Hello" },
  update: { paused: false },
};

test("an unchanged notice keeps its id so it stays dismissed", () => {
  expect(configOf(draftOf(current), current, 1000).notice?.id).toBe("old");
});

test("new notice text gets a new id", () => {
  const draft = { ...draftOf(current), notice: " Updates paused " };
  expect(configOf(draft, current, 1000).notice).toStrictEqual({
    id: "nrs",
    en: "Updates paused",
  });
});

test("empty notice text removes the notice", () => {
  const draft = {
    ...draftOf(current),
    notice: "  ",
    paused: true,
  };
  expect(configOf(draft, current, 1000)).toStrictEqual({
    off: [],
    notice: null,
    update: { paused: true },
  });
});
