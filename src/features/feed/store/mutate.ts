import { ensureFeed, feeds, setFeeds, toLog, updateFeed } from "./core.ts";
import { getEntryId } from "./entryId.ts";
import { historyViews, setHistoryViews } from "../history/views.ts";
import { enforceCap, FEED_CAP } from "./caps.ts";
import type {
  AutomodHoldStatus,
  BadgeMap,
  FeedEntry,
  FeedEvent,
  FeedMessage,
  Person,
  Redemption,
  SuspiciousInfo,
} from "../types.ts";

function updateFirst<T extends FeedEntry>(
  broadcasterId: string,
  find: (entry: FeedEntry) => entry is T,
  change: (entry: T) => void,
): boolean {
  let found = false;
  updateFeed(broadcasterId, (f) => {
    const entry = f.messages.find(find);
    if (entry) {
      change(entry);
      toLog(broadcasterId, [entry]);
      found = true;
    }
  });
  return found;
}

function updateEach<T extends FeedEntry>(
  broadcasterId: string,
  find: (entry: FeedEntry) => entry is T,
  change: (entry: T) => void,
) {
  updateFeed(broadcasterId, (f) => {
    const changed = f.messages.filter(find);
    for (const entry of changed) change(entry);
    toLog(broadcasterId, changed);
  });
}

const messageWithId =
  (id: string) =>
  (e: FeedEntry): e is FeedMessage =>
    e.kind === "message" && e.message_id === id;

const eventWithId =
  (id: string) =>
  (e: FeedEntry): e is FeedEvent =>
    e.kind === "event" && e.id === id;

export function markResent(broadcasterId: string, eventId: string) {
  updateFirst(broadcasterId, eventWithId(eventId), (e) => {
    if (e.unsent) e.unsent.resent = true;
  });
}

export function markMessageDeleted(broadcasterId: string, messageId: string) {
  updateFirst(
    broadcasterId,
    (e): e is FeedMessage =>
      e.kind === "message" &&
      (e.message_id === messageId || e.source?.messageId === messageId),
    (m) => {
      m.deleted = true;
    },
  );
}

export function markUserMessagesDeleted(
  broadcasterId: string,
  userId: string,
  sourceId?: string,
) {
  updateEach(
    broadcasterId,
    (e): e is FeedMessage =>
      e.kind === "message" &&
      e.chatter_user_id === userId &&
      (!sourceId || e.source?.id === sourceId),
    (m) => {
      m.deleted = true;
    },
  );
}

export function markAllMessagesDeleted(broadcasterId: string) {
  updateEach(
    broadcasterId,
    (e): e is FeedMessage => e.kind === "message",
    (m) => {
      m.deleted = true;
    },
  );
}

export function setPaused(broadcasterId: string, paused: boolean) {
  ensureFeed(broadcasterId);
  setFeeds(broadcasterId, "paused", paused);
}

export function setBadges(broadcasterId: string, badges: BadgeMap) {
  if (!feeds[broadcasterId]) return;
  setFeeds(broadcasterId, "badges", badges);
}

export function trimToLatest(broadcasterId: string) {
  ensureFeed(broadcasterId);
  updateFeed(broadcasterId, (f) => {
    enforceCap(f.messages, FEED_CAP);
    f.paused = false;
  });
}

export function dropFeed(broadcasterId: string) {
  setFeeds(broadcasterId, undefined);
}

export function setChannelPointsRedemption(
  broadcasterId: string,
  messageId: string,
  redemption: Redemption,
) {
  updateFirst(broadcasterId, messageWithId(messageId), (m) => {
    if (m.channel_points?.kind === "custom_reward") {
      m.channel_points.redemption = redemption;
    }
  });
}

export function setSuspicious(
  broadcasterId: string,
  messageId: string,
  info: SuspiciousInfo,
): boolean {
  return updateFirst(broadcasterId, messageWithId(messageId), (m) => {
    m.suspicious = info;
  });
}

export function addGiftRecipient(
  broadcasterId: string,
  eventId: string,
  recipient: Person,
) {
  updateFirst(broadcasterId, eventWithId(eventId), (e) => {
    e.recipients = [...(e.recipients ?? []), recipient];
  });
}

export function removeFirst(
  broadcasterId: string,
  find: (entry: FeedEntry) => boolean,
): string | null {
  let removed = null as string | null;
  updateFeed(broadcasterId, (f) => {
    const at = f.messages.findIndex(find);
    const entry = f.messages[at];
    if (!entry) return;
    const id = getEntryId(entry);
    const before = f.messages[at - 1];
    const fallback = before ? getEntryId(before) : null;
    if (f.lastSeenEntryId === id) f.lastSeenEntryId = fallback;
    if (f.dividerAtEntryId === id) f.dividerAtEntryId = fallback;
    f.messages.splice(at, 1);
    removed = id;
  });
  if (removed && historyViews[broadcasterId]) {
    setHistoryViews(broadcasterId, "entries", (entries) =>
      entries.filter((e) => getEntryId(e) !== removed),
    );
  }
  return removed;
}

export function setAutomodHoldStatus(
  broadcasterId: string,
  messageId: string,
  status: AutomodHoldStatus,
  moderator?: string,
) {
  updateFirst(broadcasterId, messageWithId(messageId), (m) => {
    if (!m.automod_hold) return;
    m.automod_hold.status = status;
    if (moderator) m.automod_hold.moderator = moderator;
  });
}
