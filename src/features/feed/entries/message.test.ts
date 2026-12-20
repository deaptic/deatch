import { expect, test } from "vite-plus/test";
import type { FeedMessage } from "../types.ts";
import { isHeldCopyOf, textOf, withoutReplyMention } from "./message.ts";

const reply = (fragments: FeedMessage["fragments"]): FeedMessage =>
  ({ fragments, reply: { parent_user_login: "viewer1" } }) as FeedMessage;

test("textOf joins fragments without separators", () => {
  expect(
    textOf({
      fragments: [
        { type: "text", text: "a " },
        { type: "text", text: "b" },
      ],
    }),
  ).toBe("a b");
});

test("withoutReplyMention drops the leading @parent and its space", () => {
  const msg = reply([
    { type: "mention", text: "@viewer1", user_login: "viewer1" },
    { type: "text", text: " hi" },
  ]);
  expect(withoutReplyMention(msg)).toStrictEqual([
    { type: "text", text: "hi" },
  ]);
});

test("withoutReplyMention keeps mentions of someone else", () => {
  const msg = reply([
    { type: "mention", text: "@viewer2", user_login: "viewer2" },
  ]);
  expect(withoutReplyMention(msg)).toStrictEqual(msg.fragments);
  expect(withoutReplyMention(reply([]))).toStrictEqual([]);
});

const held = (
  status: "pending" | "approved" | "denied",
  text = "hello",
): FeedMessage =>
  ({
    kind: "message",
    chatter_user_id: "me",
    fragments: [{ type: "text", text }],
    automod_hold: { status, mine: true },
  }) as FeedMessage;

const sent = {
  kind: "message",
  chatter_user_id: "me",
  fragments: [{ type: "text", text: "hello" }],
} as FeedMessage;

test("a held message is replaced by the same text once it is posted", () => {
  expect(isHeldCopyOf(held("pending"), sent)).toBe(true);
  expect(isHeldCopyOf(held("approved"), sent)).toBe(true);
});

test("a denied hold, other text, or someone else's message stays", () => {
  expect(isHeldCopyOf(held("denied"), sent)).toBe(false);
  expect(isHeldCopyOf(held("pending", "bye"), sent)).toBe(false);
  expect(isHeldCopyOf({ ...held("pending"), chatter_user_id: "x" }, sent)).toBe(
    false,
  );
  expect(isHeldCopyOf(sent, sent)).toBe(false);
});
