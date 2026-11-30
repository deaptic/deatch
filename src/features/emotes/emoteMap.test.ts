import { expect, test } from "vite-plus/test";
import { emoteMap, layered } from "./emoteMap.ts";

test("a later list wins a shared name", () => {
  const map = emoteMap([
    [{ name: "KEKW", url: "global", overlay: false }],
    [{ name: "KEKW", url: "channel", overlay: false }],
  ]);
  expect(map["KEKW"]?.url).toBe("channel");
});

test("chat words never hit Object.prototype", () => {
  expect(emoteMap([])["constructor"]).toBeUndefined();
});

test("a layered map reads its own emotes first, then the base", () => {
  const base = emoteMap([[{ name: "Pog", url: "base", overlay: false }]]);
  const top = emoteMap([[{ name: "MyPog", url: "mine", overlay: false }]]);
  const map = layered(base, top);
  expect(map["MyPog"]?.url).toBe("mine");
  expect(map["Pog"]?.url).toBe("base");
  expect(map["constructor"]).toBeUndefined();
  expect(base["MyPog"]).toBeUndefined();
});
