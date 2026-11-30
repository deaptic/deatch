import { expect, test } from "vite-plus/test";
import { nameStyle } from "./nameStyle.ts";

test("known effects and fonts become classes, textures load from BTTV", () => {
  expect(nameStyle("glow", "comic")).toStrictEqual({
    class: "name-glow name-font-comic",
    paint: undefined,
  });
  expect(nameStyle("midas", null)).toStrictEqual({
    class: "name-texture",
    paint: {
      background:
        "url(https://cdn.betterttv.net/assets/username_effects/midas.png)",
    },
  });
});

test("unknown or missing styles are ignored", () => {
  expect(nameStyle(null, null)).toBeUndefined();
  expect(nameStyle("x) url(evil", "wingdings")).toBeUndefined();
});
