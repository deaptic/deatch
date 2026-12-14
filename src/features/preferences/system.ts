import { prefs, setPrefs } from "./core.ts";

export const systemAutostart = () => prefs.system.autostart;
export const systemCloseToTray = () => prefs.system.closeToTray;
export const systemAlwaysOnTop = () => prefs.system.alwaysOnTop;
export const systemDiscordRichPresence = () => prefs.system.discordRichPresence;
export const systemHardwareAcceleration = () =>
  prefs.system.hardwareAcceleration;
export const systemJoinFollowedChats = () => prefs.system.followedChannels;

export function setSystemJoinFollowedChats(value: boolean) {
  setPrefs("system", "followedChannels", value);
  setPrefs("promos", "joinChats", true);
}

export function setSystemAutostart(value: boolean) {
  setPrefs("system", "autostart", value);
}

export function setSystemCloseToTray(value: boolean) {
  setPrefs("system", "closeToTray", value);
}

export function setSystemAlwaysOnTop(value: boolean) {
  setPrefs("system", "alwaysOnTop", value);
}

export function setSystemDiscordRichPresence(value: boolean) {
  setPrefs("system", "discordRichPresence", value);
}

export function setSystemHardwareAcceleration(value: boolean) {
  setPrefs("system", "hardwareAcceleration", value);
}

export const systemErrorReports = () => prefs.system.errorReports;

export function setSystemErrorReports(value: boolean) {
  setPrefs("system", "errorReports", value);
}

export const systemUsageStats = () => prefs.system.usageStats;

export function setSystemUsageStats(value: boolean) {
  setPrefs("system", "usageStats", value);
}

export const systemTranslate = () => prefs.system.translate;

export function setSystemTranslate(value: boolean) {
  setPrefs("system", "translate", value);
}
