import type { FeedEntry, FeedMessage, Fragment } from "../types.ts";

export function textOf(msg: Pick<FeedMessage, "fragments">): string {
  return msg.fragments.map((f) => f.text).join("");
}

export function withoutReplyMention(msg: FeedMessage): Fragment[] {
  const [first, ...rest] = msg.fragments;
  if (
    !msg.reply ||
    first?.type !== "mention" ||
    first.user_login !== msg.reply.parent_user_login
  ) {
    return msg.fragments;
  }
  if (rest[0]?.type === "text") {
    const trimmed = rest[0].text.trimStart();
    return trimmed
      ? [{ ...rest[0], text: trimmed }, ...rest.slice(1)]
      : rest.slice(1);
  }
  return rest;
}

export function isHeldCopyOf(
  entry: FeedEntry,
  sent: FeedMessage,
): entry is FeedMessage {
  if (entry.kind !== "message" || !entry.automod_hold?.mine) return false;
  const status = entry.automod_hold.status;
  return (
    (status === "pending" || status === "approved") &&
    entry.chatter_user_id === sent.chatter_user_id &&
    textOf(entry) === textOf(sent)
  );
}
