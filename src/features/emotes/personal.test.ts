// @vitest-environment happy-dom
import { expect, test } from "vite-plus/test";
import { personalEmotes, update } from "./personal.ts";

const emote = (name: string) => ({
  name,
  url: `https://cdn/${name}`,
  overlay: false,
});

test("a new list replaces a person's emotes, and an empty one clears them", () => {
  update({ userId: "7", emotes: [emote("A"), emote("B")], badgeUrl: null });
  update({ userId: "7", emotes: [emote("A")], badgeUrl: null });
  expect(personalEmotes("7")?.["A"]?.url).toBe("https://cdn/A");
  expect(personalEmotes("7")?.["B"]).toBeUndefined();
  update({ userId: "7", emotes: [], badgeUrl: null });
  expect(personalEmotes("7")).toBeUndefined();
});
