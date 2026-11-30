export const STORAGE_KEYS = {
  legacyPreferences: "user_preferences",
  preferencesVersion: "prefs:version",
  emoteFavorites: "emote_favorites",
  emoteUsage: "emote_usage",
  users: "cache:users",
  globalBadges: "cache:global_badges",
  globalEmotes: "cache:global_emotes",
  seenVersion: "app:seen_version",
  firstUsedAt: "app:first_used_at",
  promoHandledAt: "app:promo_handled_at",
  noticeDismissed: "app:notice_dismissed",
  usageDays: "app:usage_days",
  usageMilestones: "app:usage_milestones",
  usageSettingsOn: "app:usage_settings_on",
  usageRunning: "app:usage_running",
  updateBucket: "app:update_bucket",
} as const;

const USER_EMOTES_PREFIX = "cache:user_emotes:";
const MENTIONS_PREFIX = "mentions:";
const PREFERENCES_PREFIX = "prefs:";
const PREFERENCES_BACKUP_PREFIX = "prefs-unreadable:";

type PrefixedKey =
  | `${typeof USER_EMOTES_PREFIX}${string}`
  | `${typeof MENTIONS_PREFIX}${string}`
  | `${typeof PREFERENCES_PREFIX}${string}`
  | `${typeof PREFERENCES_BACKUP_PREFIX}${string}`;

export type StorageKey =
  | (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
  | PrefixedKey;

export const userEmotesKey = (userId: string): StorageKey =>
  `${USER_EMOTES_PREFIX}${userId}`;

export const mentionsKey = (userId: string): StorageKey =>
  `${MENTIONS_PREFIX}${userId}`;

export const preferencesKey = (section: string): StorageKey =>
  `${PREFERENCES_PREFIX}${section}`;

export function preferencesSectionOf(key: string): string | null {
  if (key === STORAGE_KEYS.preferencesVersion) return null;
  return hasUserId(key, PREFERENCES_PREFIX)
    ? key.slice(PREFERENCES_PREFIX.length)
    : null;
}

export const preferencesBackupKey = (section: string): StorageKey =>
  `${PREFERENCES_BACKUP_PREFIX}${section}`;

const fixedKeys: ReadonlySet<string> = new Set(Object.values(STORAGE_KEYS));

const hasUserId = (key: string, prefix: string) =>
  key.startsWith(prefix) && key.length > prefix.length;

export function isUserEmotesKey(key: string): boolean {
  return hasUserId(key, USER_EMOTES_PREFIX);
}

export function isStorageKey(key: string): key is StorageKey {
  return (
    fixedKeys.has(key) ||
    isUserEmotesKey(key) ||
    hasUserId(key, MENTIONS_PREFIX) ||
    hasUserId(key, PREFERENCES_PREFIX) ||
    hasUserId(key, PREFERENCES_BACKUP_PREFIX)
  );
}
