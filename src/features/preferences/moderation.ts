import { prefs, setPrefs } from "./core.ts";
import type { NewAccountAge, QuickTimeout } from "./schema/index.ts";

export const moderationAutoShoutoutOnRaid = () =>
  prefs.moderation.autoShoutoutOnRaid;
export const moderatorTools = () => prefs.moderation.moderatorTools;
export const moderationKeyboard = () => prefs.moderation.keyboard;
export const moderationQuickTimeout = () => prefs.moderation.quickTimeout;
export const moderationReasons = () => prefs.moderation.reasons;

export function setModerationAutoShoutoutOnRaid(value: boolean) {
  setPrefs("moderation", "autoShoutoutOnRaid", value);
}

export function setModeratorTools(shown: boolean) {
  setPrefs("moderation", "moderatorTools", shown);
}

export function setModerationKeyboard(value: boolean) {
  setPrefs("moderation", "keyboard", value);
}

export function setModerationQuickTimeout(value: QuickTimeout) {
  setPrefs("moderation", "quickTimeout", value);
}

export function addModerationReason(reason: string) {
  const text = reason.trim();
  if (!text || prefs.moderation.reasons.includes(text)) return;
  setPrefs("moderation", "reasons", (list) => [...list, text]);
}

export function removeModerationReason(reason: string) {
  setPrefs("moderation", "reasons", (list) => list.filter((r) => r !== reason));
}

const DAY_MS = 24 * 60 * 60 * 1000;

const NEW_ACCOUNT_AGE_MS: Record<Exclude<NewAccountAge, "off">, number> = {
  week: 7 * DAY_MS,
  month: 30 * DAY_MS,
  quarter: 90 * DAY_MS,
};

export const moderationNewAccountAge = () => prefs.moderation.newAccountAge;

export function moderationNewAccountAgeMs(): number | null {
  const age = prefs.moderation.newAccountAge;
  return age === "off" ? null : NEW_ACCOUNT_AGE_MS[age];
}

export function setModerationNewAccountAge(value: NewAccountAge) {
  setPrefs("moderation", "newAccountAge", value);
}
