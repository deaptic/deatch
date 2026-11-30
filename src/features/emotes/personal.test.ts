// @vitest-environment happy-dom
import { expect, test } from "vite-plus/test";
import { rememberBttvUser } from "../cosmetics/index.ts";
import { personalEmotes } from "./personal.ts";

const emote = (name: string) => ({
  name,
  url: `https://cdn/${name}`,
  overlay: false,
});
const user = (names: string[]) => ({
  userId: "7",
  emotes: names.map(emote),
  badgeUrl: null,
  nameEffect: null,
  nameFont: null,
});

test("a new list replaces a person's emotes, and an empty one clears them", () => {
  rememberBttvUser(user(["A", "B"]));
  rememberBttvUser(user(["A"]));
  expect(personalEmotes("7")?.["A"]?.url).toBe("https://cdn/A");
  expect(personalEmotes("7")?.["B"]).toBeUndefined();
  rememberBttvUser(user([]));
  expect(personalEmotes("7")).toBeUndefined();
});
