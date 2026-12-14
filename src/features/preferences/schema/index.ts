import { RECENT_LIMIT } from "../recentChannels.ts";
import { APPEARANCE } from "./appearance.ts";
import { FEED } from "./feed.ts";
import { LINK } from "./link.ts";
import { PROVIDERS } from "./providers.ts";
import { TRIGGERS } from "./triggers.ts";
import { TIMERS } from "./timers.ts";
import { WIDGETS } from "./widgets.ts";
import {
  bool,
  flags,
  object,
  oneOf,
  text,
  textList,
  textMap,
  type Value,
} from "./fields.ts";
import { MENTION_KINDS } from "../../../shared/mentions.ts";
import { LIVE_ORDER_PLACES, LIVE_ORDERS } from "../../../shared/liveOrder.ts";
import { PROMOS } from "../../../shared/promos.ts";
import { fromKeys } from "../../../shared/fromKeys.ts";
import { CLOCKS } from "../../../shared/time.ts";
import { LANGUAGES, systemLanguage } from "../../../shared/i18n/index.ts";

export type { BadgePref, EventPref } from "./feed.ts";

export { clip } from "./fields.ts";
export const MAX_NICKNAME_LENGTH = 25;
export const MAX_NOTE_LENGTH = 500;

export const QUICK_TIMEOUTS = ["1m", "10m", "1h", "1d"] as const;
export type QuickTimeout = (typeof QUICK_TIMEOUTS)[number];
export const NEW_ACCOUNT_AGES = ["off", "week", "month", "quarter"] as const;
export type NewAccountAge = (typeof NEW_ACCOUNT_AGES)[number];
export { TIMER_ACTIVITY, TIMER_MINUTES, type Timer } from "./timers.ts";
export {
  type ChatStyle,
  type ChatWidget,
  newChatStyle,
  type Widget,
  WIDGET_FADE_SECONDS,
  WIDGET_ALIGNS,
  WIDGET_LINES,
  WIDGET_SIDES,
  WIDGET_RANGES,
  WIDGET_WIDTHS,
} from "./widgets.ts";
export { migrate, PREFERENCES_VERSION } from "./migrations.ts";
export { changesFrom } from "./changes.ts";
export {
  BUILT_IN_TRIGGERS,
  type BuiltInTrigger,
  clampCooldown,
  type Condition,
  type ConditionalReply,
  type ConditionOp,
  CONDITION_OPS,
  MAX_TRIGGER_COOLDOWN,
  MIN_TRIGGER_COOLDOWN,
  type Trigger,
  type TriggerAction,
  type TriggerRole,
  TRIGGER_ROLES,
} from "./triggers.ts";

const SECTIONS = {
  notifications: object({
    keywords: textList({ nonEmpty: true }),
    mentionSound: bool(true),
    whisperSound: bool(true),
    streamerMode: bool(false),
    streamerAuto: bool(true),
  }),
  inbox: object({ shows: flags(MENTION_KINDS, () => true) }),
  appearance: APPEARANCE,
  feed: FEED,
  language: object({
    app: oneOf(LANGUAGES, systemLanguage),
    clock: oneOf(CLOCKS, "auto"),
  }),
  system: object({
    autostart: bool(true),
    closeToTray: bool(true),
    alwaysOnTop: bool(false),
    discordRichPresence: bool(false),
    hardwareAcceleration: bool(true),
    followedChannels: bool(false),
    errorReports: bool(true),
    usageStats: bool(true),
    translate: bool(false),
  }),
  moderation: object({
    autoShoutoutOnRaid: bool(false),
    moderatorTools: bool(true),
    keyboard: bool(false),
    quickTimeout: oneOf(QUICK_TIMEOUTS, "10m"),
    reasons: textList({ nonEmpty: true }),
    newAccountAge: oneOf(NEW_ACCOUNT_AGES, "week"),
  }),
  developer: object({ mode: bool(false) }),
  link: LINK,
  providers: PROVIDERS,
  menu: object({ channels: object({ pinned: textList() }) }),
  explore: object({
    language: text(),
    recent: textList({ limit: RECENT_LIMIT }),
  }),
  triggers: TRIGGERS,
  timers: TIMERS,
  widgets: WIDGETS,
  liveOrder: object(
    fromKeys(LIVE_ORDER_PLACES, () => oneOf(LIVE_ORDERS, "recommended")),
  ),
  promos: flags(PROMOS, () => false),
  nicknames: textMap(MAX_NICKNAME_LENGTH),
  notes: textMap(MAX_NOTE_LENGTH),
};

const PREFERENCES = object(SECTIONS);

export type UserPreferences = Value<typeof PREFERENCES>;
export type PreferencesSection = keyof UserPreferences;

export const PREFERENCES_SECTIONS = Object.keys(
  SECTIONS,
) as PreferencesSection[];

export const DEFAULT_PREFERENCES: UserPreferences = PREFERENCES.fallback();

export const sanitize = (raw: unknown): UserPreferences =>
  PREFERENCES.read(raw);
