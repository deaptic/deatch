// @vitest-environment happy-dom
import { expect, test } from "vite-plus/test";
import { unwrap } from "solid-js/store";
import type { FeedEntry, FeedEvent, FeedMessage } from "../types.ts";
import {
  ensureFeed,
  feeds,
  flushQueued,
  requeueUnlogged,
  takeUnlogged,
} from "./core.ts";
import { appendItem, appendUnsent, queueItem } from "./write.ts";
import { markMessageDeleted, markResent } from "./mutate.ts";

const message = (id: string): FeedEntry =>
  ({ kind: "message", message_id: id, timestamp: 1 }) as unknown as FeedEntry;

test("every added or changed entry waits for the log once, in its latest state", () => {
  ensureFeed("c1");
  takeUnlogged();
  appendItem("c1", message("a"));
  appendItem("c1", message("b"));
  markMessageDeleted("c1", "a");

  const taken = takeUnlogged().get("c1") ?? [];
  expect(taken.map((e) => (e as FeedMessage).message_id)).toStrictEqual([
    "a",
    "b",
  ]);
  expect((unwrap(taken[0]) as FeedMessage).deleted).toBe(true);
  expect(takeUnlogged().size).toBe(0);
});

test("a message that wasn't sent stays in the feed until it is resent once", () => {
  ensureFeed("u1");
  appendUnsent("u1", "Unable to get request body", {
    text: "hello",
    reply: "m1",
    pin: false,
  });
  const unsent = () =>
    feeds.u1?.messages.findLast((e): e is FeedEvent => e.kind === "event");
  const id = unsent()?.id ?? "";
  expect(unsent()?.system_message).toBe("Unable to get request body");
  expect(unsent()?.detail).toBe("hello");
  expect(unsent()?.unsent).toStrictEqual({
    text: "hello",
    reply: "m1",
    pin: false,
    resent: false,
  });

  markResent("u1", id);
  expect(unsent()?.unsent?.resent).toBe(true);
});

test("entries from a failed write go back ahead of newer ones, newer state winning", () => {
  ensureFeed("c1");
  takeUnlogged();
  appendItem("c1", message("b"));
  appendItem("c1", message("c"));
  requeueUnlogged("c1", [message("a"), message("b")]);

  const taken = takeUnlogged().get("c1") ?? [];
  expect(taken.map((e) => (e as FeedMessage).message_id)).toStrictEqual([
    "a",
    "b",
    "c",
  ]);
});

test("queued entries land together and before any later change", () => {
  ensureFeed("q1");
  queueItem("q1", message("a"));
  queueItem("q1", message("b"));
  expect(feeds.q1?.messages).toHaveLength(0);
  markMessageDeleted("q1", "a");
  const [a, b] = (feeds.q1?.messages ?? []) as FeedMessage[];
  expect([a?.message_id, a?.deleted, b?.message_id]).toStrictEqual([
    "a",
    true,
    "b",
  ]);
  queueItem("q1", message("c"));
  flushQueued();
  expect(feeds.q1?.messages).toHaveLength(3);
});
