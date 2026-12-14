import { expect, test, vi } from "vite-plus/test";
import type { FetchedPage } from "../../shared/types/index.ts";
import * as followHistory from "../../platform/twitch/followHistory.ts";
import * as followerSave from "./followerSave.ts";

vi.mock("../../platform/twitch/followHistory.ts", () => ({
  saveFollowersPage: vi.fn(),
  finishFollowersSave: vi.fn(),
  savedFollowers: vi.fn(),
  clearSavedFollowers: vi.fn(),
}));
vi.mock("../users/index.ts", () => ({ user: () => ({ id: "me" }) }));

test("stopping waits for the page being saved before deleting", async () => {
  const order: string[] = [];
  let finishPage: (page: FetchedPage) => void = () => {};
  vi.mocked(followHistory.saveFollowersPage).mockReturnValue(
    new Promise((resolve) => (finishPage = resolve)),
  );
  vi.mocked(followHistory.clearSavedFollowers).mockImplementation(async () => {
    order.push("cleared");
  });

  const saving = followerSave.begin();
  const stopping = followerSave.clear();
  order.push("page sent");
  finishPage({ fetched: 100, total: 200, cursor: "next" });
  await Promise.all([saving, stopping]);

  expect(order).toStrictEqual(["page sent", "cleared"]);
  expect(followHistory.saveFollowersPage).toHaveBeenCalledTimes(1);
  expect(followHistory.finishFollowersSave).not.toHaveBeenCalled();
  expect(followerSave.state()).toStrictEqual({ kind: "idle" });
  expect(followerSave.savedAt()).toBe(null);
});
