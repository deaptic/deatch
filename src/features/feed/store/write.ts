import { isSilent, queueUpdate, toLog, updateFeed } from "./core.ts";
import { getEntryId } from "./entryId.ts";
import { append, insert, prepend } from "./ops.ts";
import { limitFor } from "./caps.ts";
import type { ChannelFeed } from "./core.ts";
import { isBackground } from "../../channels/index.ts";
import type { FeedEntry, NoticeText, Unsent } from "../types.ts";
import { feedEvent, noticeText } from "../entries/feedEvent.ts";
import { LOCAL, UNSENT } from "../../../shared/moderateActions.ts";
import { selectedChannel } from "../../navigation/index.ts";
import { errorMessage } from "../../../shared/error.ts";

const limitOf = (broadcasterId: string, f: ChannelFeed) =>
  limitFor(f.paused, isBackground(broadcasterId));

function appendTo(broadcasterId: string, f: ChannelFeed, item: FeedEntry) {
  const added = append(f.messages, item, limitOf(broadcasterId, f));
  if (!added) return false;
  toLog(broadcasterId, [item]);
  const isActive = selectedChannel()?.id === broadcasterId;
  if (isActive && !f.paused && !isSilent(item)) {
    f.lastSeenEntryId = getEntryId(item);
  }
  return true;
}

export function appendItem(broadcasterId: string, item: FeedEntry): boolean {
  let added = false;
  updateFeed(broadcasterId, (f) => {
    added = appendTo(broadcasterId, f, item);
  });
  return added;
}

export function queueItem(broadcasterId: string, item: FeedEntry): void {
  queueUpdate(broadcasterId, (f) => appendTo(broadcasterId, f, item));
}

export function appendLocalNotice(
  broadcasterId: string,
  notice: string | NoticeText,
  noticeType = LOCAL,
) {
  appendItem(
    broadcasterId,
    feedEvent(noticeType, notice, Date.now(), { silent: true }),
  );
}

export function appendUnsent(
  broadcasterId: string,
  reason: string,
  unsent: Omit<Unsent, "resent">,
) {
  appendItem(
    broadcasterId,
    feedEvent(UNSENT, noticeText(reason, unsent.text), Date.now(), {
      silent: true,
      unsent: { ...unsent, resent: false },
    }),
  );
}

export const noticeOnFailure = (broadcasterId: string) => (error: unknown) =>
  appendLocalNotice(broadcasterId, errorMessage(error));

export function insertEntries(
  broadcasterId: string,
  items: FeedEntry[],
): FeedEntry[] {
  let added: FeedEntry[] = [];
  updateFeed(broadcasterId, (f) => {
    added = insert(f.messages, items, limitOf(broadcasterId, f));
    toLog(broadcasterId, added);
  });
  return added;
}

export function prependEntries(
  broadcasterId: string,
  items: FeedEntry[],
): FeedEntry[] {
  let added: FeedEntry[] = [];
  updateFeed(broadcasterId, (f) => {
    f.backfilled = true;
    added = prepend(f.messages, items, limitOf(broadcasterId, f));
    toLog(broadcasterId, added);
    const last = f.messages.at(-1);
    if (!f.lastSeenEntryId && last) f.lastSeenEntryId = getEntryId(last);
  });
  return added;
}
