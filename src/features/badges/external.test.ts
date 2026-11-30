// @vitest-environment happy-dom
import { expect, test } from "vite-plus/test";
import { createRoot, createEffect } from "solid-js";
import {
  addFfzListedBadges,
  addListedBadges,
  ffzListedBadges,
  listedBadge,
} from "./external.ts";

test("adding badges that are already known changes nothing", () => {
  const badge = { userId: "7", title: "Supporter", url: "s" };
  let runs = 0;
  const dispose = createRoot((dispose) => {
    createEffect(() => {
      listedBadge("7");
      ffzListedBadges("7");
      runs++;
    });
    return dispose;
  });
  addListedBadges([badge]);
  addFfzListedBadges([badge]);
  const afterFirst = runs;
  addListedBadges([badge]);
  addFfzListedBadges([badge]);
  addListedBadges([]);
  addFfzListedBadges([]);
  expect(runs).toBe(afterFirst);
  dispose();
});
