import { reconcile } from "solid-js/store";
import type { ExternalProvider } from "../../shared/externalProviders.ts";
import type { ProvidersPreferences } from "./schema/providers.ts";
import { prefs, setPrefs } from "./core.ts";

export type ProviderOption<P extends ExternalProvider> =
  keyof ProvidersPreferences[P] & string;

export function providerSetting<P extends ExternalProvider>(
  provider: P,
  option: ProviderOption<P>,
): boolean {
  return (
    (prefs.providers[provider] as Record<string, boolean>)[option] ?? false
  );
}

export function setProviderSetting<P extends ExternalProvider>(
  provider: P,
  option: ProviderOption<P>,
  value: boolean,
) {
  setPrefs("providers", provider, option as never, value as never);
}

export const providerSettings = (): ProvidersPreferences => ({
  sevenTv: { ...prefs.providers.sevenTv },
  betterTtv: { ...prefs.providers.betterTtv },
  frankerFaceZ: { ...prefs.providers.frankerFaceZ },
});

export function setProviderSettings(value: ProvidersPreferences) {
  setPrefs("providers", reconcile(value));
}
