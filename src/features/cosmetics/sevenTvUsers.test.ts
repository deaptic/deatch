// @vitest-environment happy-dom
import { expect, test } from "vite-plus/test";
import {
  rememberCosmetic,
  rememberEntitlement,
  sevenTvBadge,
  sevenTvPaint,
} from "./sevenTvUsers.ts";

const badge = (id: string) => ({
  cosmetic: {
    kind: "badge" as const,
    id,
    title: `Badge ${id}`,
    url: `u/${id}`,
  },
});
const entitled = (refId: string, granted: boolean) => ({
  userId: "7",
  kind: "badge" as const,
  refId,
  granted,
});

test("a user shows the badge they were given, until it is taken back", () => {
  rememberCosmetic(badge("b1"));
  rememberCosmetic(badge("b2"));
  rememberEntitlement(entitled("b1", true));
  expect(sevenTvBadge("7")).toStrictEqual({ title: "Badge b1", url: "u/b1" });
  rememberEntitlement(entitled("b2", true));
  rememberEntitlement(entitled("b1", false));
  expect(sevenTvBadge("7")?.title).toBe("Badge b2");
  rememberEntitlement(entitled("b2", false));
  expect(sevenTvBadge("7")).toBeUndefined();
});

const PAINT = {
  background: "bg",
  position: "0% 0%",
  size: "100% 100%",
  repeat: "repeat",
  shadow: null,
};

test("a paint and a badge are kept apart for the same user", () => {
  rememberCosmetic({
    cosmetic: { kind: "paint", id: "p1", style: PAINT },
  });
  rememberEntitlement({
    userId: "9",
    kind: "paint",
    refId: "p1",
    granted: true,
  });
  expect(sevenTvPaint("9")).toStrictEqual(PAINT);
  expect(sevenTvBadge("9")).toBeUndefined();
});
