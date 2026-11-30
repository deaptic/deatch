// @vitest-environment happy-dom
import { expect, test } from "vite-plus/test";
import { rememberBttvUser, rememberEntitlement } from "../cosmetics/index.ts";
import { personalEmotes } from "./personal.ts";
import { applyUpdate as applyPersonalUpdate } from "./sevenTvPersonal.ts";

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

test("a 7TV personal set fills in from its updates once its owner is known", () => {
  applyPersonalUpdate({
    id: "s1",
    actor: null,
    added: [emote("Mine")],
    removed: [],
    renamed: [],
  });
  rememberEntitlement({
    userId: "9",
    kind: "emoteSet",
    refId: "s1",
    granted: true,
  });
  expect(personalEmotes("9")?.["Mine"]?.url).toBe("https://cdn/Mine");
});
