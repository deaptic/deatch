import { expect, test } from "vite-plus/test";
import { isModifier, modifierClasses } from "./modifiers.ts";

test("only BTTV's prefix modifiers count", () => {
  expect(isModifier("w!")).toBe(true);
  expect(isModifier("x!")).toBe(false);
  expect(isModifier("w")).toBe(false);
});

test("modifiers combine, and party with shake share one animation", () => {
  expect(modifierClasses(["w!", "h!"])).toStrictEqual({
    image: "emote-wide emote-flip-x",
    frame: "",
  });
  expect(modifierClasses(["p!", "s!", "z!"])).toStrictEqual({
    image: "emote-party-shake",
    frame: "emote-zero-space",
  });
});
