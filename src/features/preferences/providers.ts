import type { ExternalProvider } from "../../shared/externalProviders.ts";
import type { ProvidersPreferences } from "./schema/providers.ts";
import { prefs, setPrefs } from "./core.ts";

export type BetterTtvOption = Exclude<
  keyof ProvidersPreferences["betterTtv"],
  "emotes"
>;

export const providerEmotes = (provider: ExternalProvider) =>
  prefs.providers[provider].emotes;

export function setProviderEmotes(provider: ExternalProvider, value: boolean) {
  setPrefs("providers", provider, "emotes", value);
}

export const betterTtv = (option: BetterTtvOption) =>
  prefs.providers.betterTtv[option];

export function setBetterTtv(option: BetterTtvOption, value: boolean) {
  setPrefs("providers", "betterTtv", option, value);
}
