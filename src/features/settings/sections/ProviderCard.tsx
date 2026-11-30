import { For } from "solid-js";
import { t, type MessageKey } from "../../../shared/i18n/index.ts";
import Card from "../../../kit/Card.tsx";
import CardLabel from "../../../kit/CardLabel.tsx";
import FormRow from "../../../kit/FormRow.tsx";
import Toggle from "../../../kit/Toggle.tsx";
import type { ExternalProvider } from "../../../shared/externalProviders.ts";
import { PROVIDER_NAMES } from "../../emotes/index.ts";
import {
  type ProviderOption,
  providerSetting,
  setProviderSetting,
} from "../../preferences/index.ts";

const OPTIONS: { [P in ExternalProvider]: ProviderOption<P>[] } = {
  sevenTv: ["emotes", "badges", "paints"],
  betterTtv: ["emotes", "badges", "nameEffects", "personalEmotes"],
  frankerFaceZ: ["emotes", "badges", "roomBadges"],
};

const TEXT: Record<string, [MessageKey, MessageKey]> = {
  emotes: [
    "SETTINGS_INTEGRATIONS_EMOTES_LABEL",
    "SETTINGS_INTEGRATIONS_EMOTES_DESCRIPTION",
  ],
  badges: [
    "SETTINGS_INTEGRATIONS_BADGES_LABEL",
    "SETTINGS_INTEGRATIONS_BADGES_DESCRIPTION",
  ],
  nameEffects: [
    "SETTINGS_INTEGRATIONS_NAME_EFFECTS_LABEL",
    "SETTINGS_INTEGRATIONS_NAME_EFFECTS_DESCRIPTION",
  ],
  personalEmotes: [
    "SETTINGS_INTEGRATIONS_PERSONAL_EMOTES_LABEL",
    "SETTINGS_INTEGRATIONS_PERSONAL_EMOTES_DESCRIPTION",
  ],
  paints: [
    "SETTINGS_INTEGRATIONS_PAINTS_LABEL",
    "SETTINGS_INTEGRATIONS_PAINTS_DESCRIPTION",
  ],
  roomBadges: [
    "SETTINGS_INTEGRATIONS_ROOM_BADGES_LABEL",
    "SETTINGS_INTEGRATIONS_ROOM_BADGES_DESCRIPTION",
  ],
};

export default function ProviderCard<P extends ExternalProvider>(props: {
  provider: P;
}) {
  return (
    <Card>
      <CardLabel>{PROVIDER_NAMES[props.provider]}</CardLabel>
      <For each={OPTIONS[props.provider] as ProviderOption<P>[]}>
        {(option) => {
          const [label, description] = TEXT[option]!;
          return (
            <FormRow
              label={t(label)}
              description={t(description)}
              keywords={[PROVIDER_NAMES[props.provider]]}
            >
              <Toggle
                label={t(label)}
                checked={providerSetting(props.provider, option)}
                onChange={(on) =>
                  setProviderSetting(props.provider, option, on)
                }
              />
            </FormRow>
          );
        }}
      </For>
    </Card>
  );
}
