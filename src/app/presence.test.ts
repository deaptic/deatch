import { expect, test } from "vite-plus/test";
import { formatCount } from "../shared/format/stream.ts";
import { categoryUrl } from "../shared/twitchUrl.ts";
import type { Stream, User } from "../shared/types/index.ts";
import {
  buildPresence,
  type PresenceContext,
  presenceMode,
} from "./presence.ts";

const channel: User = {
  id: "1",
  login: "broadcaster",
  displayName: "Broadcaster",
  description: "",
  profileImageUrl: "https://cdn/broadcaster.png",
  offlineImageUrl: null,
  broadcasterType: "partner",
  createdAt: "2020-01-01T00:00:00Z",
};

const stream = (extra: Partial<Stream> = {}): Stream => ({
  id: "s1",
  user: { id: "1", login: "broadcaster", displayName: "Broadcaster" },
  game: { id: "g1", name: "Chess" },
  title: "Chess with chat",
  viewerCount: 1234,
  startedAt: "2026-10-01T10:00:00Z",
  language: "en",
  thumbnailUrl: "",
  tags: [],
  isMature: false,
  ...extra,
});

const ctx = (extra: Partial<PresenceContext> = {}): PresenceContext => ({
  enabled: true,
  away: false,
  authenticated: true,
  channel,
  exploreOpen: false,
  exploreCategory: null,
  liveStreams: [],
  ...extra,
});

const session = { startedAt: 100 };

test("no presence when disabled or signed out", () => {
  expect(presenceMode(ctx({ enabled: false }))).toBeNull();
  expect(presenceMode(ctx({ authenticated: false }))).toBeNull();
});

test("Explore or no channel counts as browsing", () => {
  expect(presenceMode(ctx({ exploreOpen: true }))).toBe("browsing");
  expect(presenceMode(ctx({ channel: null }))).toBe("browsing");
  const activity = buildPresence(ctx({ exploreOpen: true }), session);
  expect(activity.details).toBe("Browsing Twitch");
  expect(activity.largeImage).toBe("browsing");
  expect(activity.stateText).toBeUndefined();
  expect(activity.startedAt).toBe(100);
});

test("a live channel shows its game, viewers and stream start", () => {
  const activity = buildPresence(ctx({ liveStreams: [stream()] }), session);
  expect(presenceMode(ctx())).toBe("ch:1");
  expect(activity.stateText).toBe(`Chess · ${formatCount(1234)} viewers`);
  expect(activity.largeText).toBe("Chess with chat");
  expect(activity.startedAt).toStrictEqual(
    Date.parse("2026-10-01T10:00:00Z") / 1000,
  );
});

test("an offline channel is Offline, with no timer", () => {
  const offline = buildPresence(ctx(), session);
  expect(offline.stateText).toBe("Offline");
  expect(offline.startedAt).toBeUndefined();
});

test("long titles are cut without splitting an emoji", () => {
  const title = "a".repeat(126) + "😀" + "tail";
  const { largeText } = buildPresence(
    ctx({ liveStreams: [stream({ title })] }),
    session,
  );
  expect(largeText).toStrictEqual("a".repeat(126) + "…");
  expect(largeText!.length <= 128).toBe(true);
});

test("every status links friends to the app", () => {
  const getApp = {
    label: "Get app",
    url: "https://github.com/deaptic/deatch/releases/latest",
  };
  expect(
    buildPresence(ctx({ exploreOpen: true }), session).buttons,
  ).toStrictEqual([getApp]);
  expect(buildPresence(ctx(), session).buttons).toStrictEqual([
    {
      label: "Open on Twitch",
      url: "https://twitch.tv/broadcaster",
    },
    getApp,
  ]);
});

test("live channels show their viewers, with or without a game", () => {
  const own = buildPresence(ctx({ liveStreams: [stream()] }), session);
  expect(own.stateText).toBe(`Chess · ${formatCount(1234)} viewers`);
  const noGame = buildPresence(
    ctx({ liveStreams: [stream({ game: { id: "", name: "" } })] }),
    session,
  );
  expect(noGame.stateText).toBe(`${formatCount(1234)} viewers`);
});

test("away shows only that you use Deatch", () => {
  const away = ctx({ away: true, liveStreams: [stream()] });
  expect(presenceMode(away)).toBe("away");
  expect(buildPresence(away, session)).toStrictEqual({
    details: "Twitch chat app",
    largeImage: "chat",
    largeText: "Twitch chat app",
    buttons: [
      {
        label: "Get app",
        url: "https://github.com/deaptic/deatch/releases/latest",
      },
    ],
  });
});

test("Explore names the category you are browsing", () => {
  const picked = buildPresence(
    ctx({ exploreOpen: true, exploreCategory: "Just Chatting" }),
    session,
  );
  expect(picked.details).toBe("Browsing Twitch");
  expect(picked.stateText).toBe("Just Chatting");
  expect(picked.stateUrl).toBe(categoryUrl("Just Chatting"));
  const home = buildPresence(
    ctx({ channel: null, exploreCategory: "Just Chatting" }),
    session,
  );
  expect(home.details).toBe("Browsing Twitch");
  expect(home.stateText).toBeUndefined();
});

test("a channel without a picture shows the chat image", () => {
  const plain = buildPresence(
    ctx({ channel: { ...channel, profileImageUrl: "" } }),
    session,
  );
  expect(plain.largeImage).toBe("chat");
});
