import { expect, test, vi } from "vite-plus/test";
import type { FeedEntry } from "../types.ts";
import { getEntryId } from "../store/entryId.ts";
import * as feedLog from "./feedLog.ts";
import { around, older } from "./history.ts";
import { historyViews } from "./views.ts";

vi.mock("./feedLog.ts", () => ({ page: vi.fn(), around: vi.fn() }));
vi.mock("../store/index.ts", () => ({ feeds: {} }));

const m = (n: number): FeedEntry =>
  ({ kind: "message", message_id: `m${n}`, timestamp: n }) as FeedEntry;

test("older messages loading during a jump don't replace the jump's view", async () => {
  let finishOlder: (page: FeedEntry[]) => void = () => {};
  vi.mocked(feedLog.page).mockReturnValue(
    new Promise((resolve) => (finishOlder = resolve)),
  );
  vi.mocked(feedLog.around).mockResolvedValue([m(4), m(5), m(6)]);

  const jumped = around("c1", "m5");
  const loadingOlder = older("c1");
  expect(await jumped).toBe("opened");
  finishOlder([m(1), m(2)]);
  await loadingOlder;

  expect(historyViews["c1"]?.entries.map(getEntryId)).toStrictEqual([
    "m4",
    "m5",
    "m6",
  ]);
});
