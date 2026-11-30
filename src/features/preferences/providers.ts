import type { ExternalProvider } from "../../shared/externalProviders.ts";
import { prefs, setPrefs } from "./core.ts";

export const providerEmotes = (provider: ExternalProvider) =>
  prefs.providers[provider].emotes;

export function setProviderEmotes(provider: ExternalProvider, value: boolean) {
  setPrefs("providers", provider, "emotes", value);
}

export const betterTtvBadges = () => prefs.providers.betterTtv.badges;

export function setBetterTtvBadges(value: boolean) {
  setPrefs("providers", "betterTtv", "badges", value);
}
