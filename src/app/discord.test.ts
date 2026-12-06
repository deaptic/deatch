import { afterEach, expect, test, vi } from "vite-plus/test";
import { discordConnect, discordSetActivity } from "../platform/discord.ts";
import { applyPresence } from "./discord.ts";
import type { PresenceContext } from "./presence.ts";

vi.mock("../platform/discord.ts", () => ({
  discordConnect: vi.fn(() => Promise.resolve(true)),
  discordDisconnect: vi.fn(() => Promise.resolve()),
  discordSetActivity: vi.fn(() => Promise.resolve()),
}));

afterEach(() => {
  vi.useRealTimers();
});

const browsing = (category: string): PresenceContext => ({
  enabled: true,
  away: false,
  authenticated: true,
  channel: null,
  exploreOpen: true,
  exploreCategory: category,
  liveStreams: [],
});

const sentCategories = () =>
  vi.mocked(discordSetActivity).mock.calls.map(([a]) => a.stateText);

test("nothing is sent while Discord isn't running", async () => {
  vi.useFakeTimers();
  vi.mocked(discordConnect).mockResolvedValue(false);
  applyPresence(browsing("Chess"));
  await vi.advanceTimersByTimeAsync(1600);
  expect(discordSetActivity).not.toHaveBeenCalled();
  vi.mocked(discordConnect).mockResolvedValue(true);
});

test("quick changes wait for Discord's limit and end on the latest", async () => {
  vi.useFakeTimers();
  applyPresence(browsing("Chess"));
  await vi.advanceTimersByTimeAsync(1600);
  expect(sentCategories()).toStrictEqual(["Chess"]);

  applyPresence(browsing("Art"));
  applyPresence(browsing("Music"));
  await vi.advanceTimersByTimeAsync(2000);
  expect(sentCategories()).toStrictEqual(["Chess"]);

  await vi.advanceTimersByTimeAsync(2000);
  expect(sentCategories()).toStrictEqual(["Chess", "Music"]);
});
