import { expect, test } from "vite-plus/test";
import { ffzBadgesByUser } from "./ffzBadges.ts";

test("FFZ badges are listed once per user they belong to", () => {
  expect(
    ffzBadgesByUser({
      badges: [{ id: 3, title: "FFZ Supporter", url: "s" }],
      users: { "3": ["1", "2"], "9": ["1"] },
    }),
  ).toStrictEqual([
    { userId: "1", title: "FFZ Supporter", url: "s" },
    { userId: "2", title: "FFZ Supporter", url: "s" },
  ]);
});
