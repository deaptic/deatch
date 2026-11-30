import { expect, test } from "vite-plus/test";
import { emoteMap } from "./emoteMap.ts";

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
