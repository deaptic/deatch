import type { ExternalProvider } from "../../shared/externalProviders.ts";
import { prefs, setPrefs } from "./core.ts";

export const providerEmotes = (provider: ExternalProvider) =>
  prefs.providers[provider].emotes;

export function setProviderEmotes(provider: ExternalProvider, value: boolean) {
  setPrefs("providers", provider, "emotes", value);
}
