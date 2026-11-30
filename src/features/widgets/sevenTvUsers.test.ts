// @vitest-environment happy-dom
import { expect, test } from "vite-plus/test";
import { sevenTvBadge } from "../cosmetics/index.ts";
import { rememberSevenTvUser } from "./sevenTvUsers.ts";

test("the widget drops a 7TV badge once its owner no longer has one", () => {
  const badge = { title: "Sub", url: "b" };
  rememberSevenTvUser({ userId: "7", badge, paint: null, emotes: [] });
  expect(sevenTvBadge("7")).toStrictEqual(badge);
  rememberSevenTvUser({ userId: "7", badge: null, paint: null, emotes: [] });
  expect(sevenTvBadge("7")).toBeUndefined();
});
