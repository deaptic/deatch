import { expect, test } from "vite-plus/test";
import { ffzModifier, isModifier, modifierClasses } from "./modifiers.ts";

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

test("FFZ modifier emotes are recognised only from FFZ", () => {
  const ffz = (
    name: string,
    host = "https://cdn.frankerfacez.com/emote/1/1",
  ) => ({
    name,
    url: host,
    overlay: false,
  });
  expect(ffzModifier(ffz("ffzW"))).toBe("ffzW");
  expect(
    ffzModifier(ffz("ffzW", "https://cdn.7tv.app/emote/1/1x.webp")),
  ).toBeUndefined();
  expect(ffzModifier(ffz("Kappa"))).toBeUndefined();
  expect(modifierClasses(["ffzHyper", "ffzW"]).image).toBe(
    "emote-wide emote-party-shake",
  );
  expect(modifierClasses(["ffzSpin"]).image).toBe("emote-spin");
});
