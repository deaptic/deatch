import { reconcile } from "solid-js/store";
import type { ExternalProvider } from "../../shared/externalProviders.ts";
import type { ProvidersPreferences } from "./schema/providers.ts";
import { remoteOff } from "../remote/index.ts";
import { prefs, setPrefs } from "./core.ts";

export type ProviderOption<P extends ExternalProvider> =
  keyof ProvidersPreferences[P] & string;

export function providerChoice<P extends ExternalProvider>(
  provider: P,
  option: ProviderOption<P>,
): boolean {
  return (
    (prefs.providers[provider] as Record<string, boolean>)[option] ?? false
  );
}

export function providerSetting<P extends ExternalProvider>(
  provider: P,
  option: ProviderOption<P>,
): boolean {
  return !remoteOff(provider) && providerChoice(provider, option);
}

export function setProviderSetting<P extends ExternalProvider>(
  provider: P,
  option: ProviderOption<P>,
  value: boolean,
) {
  setPrefs("providers", provider, option as never, value as never);
}

function effective<P extends ExternalProvider>(
  provider: P,
): ProvidersPreferences[P] {
  const options = Object.keys(prefs.providers[provider]) as ProviderOption<P>[];
  return Object.fromEntries(
    options.map((option) => [option, providerSetting(provider, option)]),
  ) as ProvidersPreferences[P];
}

export const providerSettings = (): ProvidersPreferences => ({
  sevenTv: effective("sevenTv"),
  betterTtv: effective("betterTtv"),
  frankerFaceZ: effective("frankerFaceZ"),
});

export function setProviderSettings(value: ProvidersPreferences) {
  setPrefs("providers", reconcile(value));
}
