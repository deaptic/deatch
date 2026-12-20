// @vitest-environment happy-dom
import { beforeEach, expect, test, vi } from "vite-plus/test";
import type { FeedEntry } from "../types.ts";
import type { User } from "../../../shared/types/index.ts";
import { userFromRef } from "../../../shared/user.ts";
import { commitSelectedChannel } from "../../navigation/index.ts";
import { setFeedEvent, setFeedShowEvents } from "../../preferences/index.ts";
import { ensureFeed, setFeeds } from "./core.ts";
import { appendItem } from "./write.ts";
import {
  hasUnread,
  unseenCount,
  isFeedEntryVisible,
  markSeen,
} from "./read.ts";
import { removeFirst, setPaused } from "./mutate.ts";
import { getEntryId } from "./entryId.ts";
import * as blocks from "../../blocks/index.ts";

vi.mock("../../../platform/twitch/blocks.ts", () => ({
  blockUser: () => Promise.resolve(),
  unblockUser: () => Promise.resolve(),
  getBlockedUsers: () => Promise.resolve([]),
}));

const message = (id: string, chatter = "c1"): FeedEntry =>
  ({
    kind: "message",
    message_id: id,
    chatter_user_id: chatter,
    timestamp: 1,
  }) as unknown as FeedEntry;

const event = (id: string, notice_type: string, silent = false): FeedEntry =>
  ({
    kind: "event",
    id,
    notice_type,
    silent,
    timestamp: 1,
  }) as unknown as FeedEntry;

const channel = (id: string): User =>
  userFromRef({ id, login: id, displayName: id });

beforeEach(() => {
  commitSelectedChannel(null);
  setFeedShowEvents(true);
  setFeedEvent("message", true);
  setFeedEvent("raid", true);
});

test("a channel is unread once something visible lands after it was seen", () => {
  ensureFeed("u1");
  expect(hasUnread("u1")).toBe(false);
  appendItem("u1", message("a"));
  expect(hasUnread("u1")).toBe(true);
  markSeen("u1");
  expect(hasUnread("u1")).toBe(false);
  appendItem("u1", event("e", "raid", true));
  expect(hasUnread("u1")).toBe(false);
  appendItem("u1", message("b"));
  expect(hasUnread("u1")).toBe(true);
});

test("the open channel and a missing feed are never unread", () => {
  ensureFeed("u2");
  appendItem("u2", message("a"));
  commitSelectedChannel(channel("u2"));
  expect(hasUnread("u2")).toBe(false);
  expect(hasUnread("missing")).toBe(false);
});

test("marking a channel read clears it even with a divider standing", () => {
  ensureFeed("u3");
  appendItem("u3", message("a"));
  appendItem("u3", message("b"));
  setFeeds("u3", "dividerAtEntryId", "a");
  setFeeds("u3", "lastSeenEntryId", "b");
  expect(hasUnread("u3")).toBe(false);
});

test("hidden event types and messages drop out, AutoMod holds stay", () => {
  expect(isFeedEntryVisible(event("e", "raid"))).toBe(true);
  setFeedEvent("raid", false);
  expect(isFeedEntryVisible(event("e", "raid"))).toBe(false);
  setFeedEvent("raid", true);
  setFeedShowEvents(false);
  expect(isFeedEntryVisible(event("e", "raid"))).toBe(false);
  expect(isFeedEntryVisible(event("e", "not_an_event_type"))).toBe(true);

  setFeedEvent("message", false);
  expect(isFeedEntryVisible(message("m"))).toBe(false);
  const held = { ...message("h"), automod_hold: {} } as unknown as FeedEntry;
  expect(isFeedEntryVisible(held)).toBe(true);
});

test("messages from blocked users are hidden until they are unblocked", async () => {
  await blocks.block({ id: "c2", login: "viewer2", displayName: "viewer2" });
  expect(isFeedEntryVisible(message("m", "c2"))).toBe(false);
  expect(isFeedEntryVisible(message("m", "c1"))).toBe(true);
  await blocks.unblock("c2");
  expect(isFeedEntryVisible(message("m", "c2"))).toBe(true);
});

test("the open channel counts only visible messages that arrived while paused", () => {
  commitSelectedChannel(channel("u9"));
  ensureFeed("u9");
  appendItem("u9", message("a"));
  expect(unseenCount("u9")).toBe(0);
  setPaused("u9", true);
  expect(unseenCount("u9")).toBe(0);
  appendItem("u9", event("e", "raid", true));
  expect(unseenCount("u9")).toBe(0);
  appendItem("u9", message("b"));
  appendItem("u9", message("c"));
  expect(unseenCount("u9")).toBe(2);
  markSeen("u9");
  expect(unseenCount("u9")).toBe(0);
});

test("removing the last seen row keeps the unread count to what came after", () => {
  ensureFeed("u4");
  appendItem("u4", message("a"));
  appendItem("u4", message("held"));
  appendItem("u4", message("b"));
  setFeeds("u4", "lastSeenEntryId", "held");
  setFeeds("u4", "dividerAtEntryId", "held");

  expect(removeFirst("u4", (e) => getEntryId(e) === "held")).toBe("held");

  expect(unseenCount("u4")).toBe(1);
  expect(removeFirst("u4", (e) => getEntryId(e) === "held")).toBe(null);
});
