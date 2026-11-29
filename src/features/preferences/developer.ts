import { prefs, setPrefs } from "./core.ts";

export const developerMode = () => prefs.developer.mode;

export function setDeveloperMode(value: boolean) {
  setPrefs("developer", "mode", value);
}
