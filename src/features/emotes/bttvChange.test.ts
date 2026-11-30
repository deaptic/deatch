import { expect, test } from "vite-plus/test";
import { apply, describe } from "./bttvChange.ts";

const POG = {
  name: "Pog",
  url: "https://cdn.betterttv.net/emote/e1/1x",
  overlay: false,
};
const KEK = {
  name: "Kek",
  url: "https://cdn.betterttv.net/emote/e2/1x",
  overlay: false,
};

test("adds, renames and removes emotes by their image", () => {
  expect(apply([KEK], { kind: "added", emote: POG })).toStrictEqual([KEK, POG]);
  expect(apply([POG], { kind: "added", emote: POG })).toStrictEqual([POG]);
  expect(
    apply([POG, KEK], { kind: "renamed", url: POG.url, name: "PogU" }),
  ).toStrictEqual([{ ...POG, name: "PogU" }, KEK]);
  expect(apply([POG, KEK], { kind: "removed", url: POG.url })).toStrictEqual([
    KEK,
  ]);
});

test("describes a change only when the emote's old name is known", () => {
  expect(describe([], { kind: "added", emote: POG })).toContain("Pog");
  expect(
    describe([POG], { kind: "renamed", url: POG.url, name: "PogU" }),
  ).toMatch(/Pog.*PogU/);
  expect(describe([POG], { kind: "removed", url: POG.url })).toContain("Pog");
  expect(describe([], { kind: "removed", url: POG.url })).toBeNull();
});
