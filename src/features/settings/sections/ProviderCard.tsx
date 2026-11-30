import { For } from "solid-js";
import { t, type MessageKey } from "../../../shared/i18n/index.ts";
import Card from "../../../kit/Card.tsx";
import CardLabel from "../../../kit/CardLabel.tsx";
import FormRow from "../../../kit/FormRow.tsx";
import Toggle from "../../../kit/Toggle.tsx";
import type { ExternalProvider } from "../../../shared/externalProviders.ts";
import { PROVIDER_NAMES } from "../../emotes/index.ts";
import {
  betterTtv,
  type BetterTtvOption,
  providerEmotes,
  setBetterTtv,
  setProviderEmotes,
} from "../../preferences/index.ts";

type Row = {
  label: MessageKey;
  description: MessageKey;
  checked: () => boolean;
  onChange: (on: boolean) => void;
};

const BETTER_TTV_ROWS: [BetterTtvOption, MessageKey, MessageKey][] = [
  [
    "badges",
    "SETTINGS_INTEGRATIONS_BADGES_LABEL",
    "SETTINGS_INTEGRATIONS_BADGES_DESCRIPTION",
  ],
  [
    "nameEffects",
    "SETTINGS_INTEGRATIONS_NAME_EFFECTS_LABEL",
    "SETTINGS_INTEGRATIONS_NAME_EFFECTS_DESCRIPTION",
  ],
  [
    "personalEmotes",
    "SETTINGS_INTEGRATIONS_PERSONAL_EMOTES_LABEL",
    "SETTINGS_INTEGRATIONS_PERSONAL_EMOTES_DESCRIPTION",
  ],
];

function rows(provider: ExternalProvider): Row[] {
  const emotes: Row = {
    label: "SETTINGS_INTEGRATIONS_EMOTES_LABEL",
    description: "SETTINGS_INTEGRATIONS_EMOTES_DESCRIPTION",
    checked: () => providerEmotes(provider),
    onChange: (on) => setProviderEmotes(provider, on),
  };
  if (provider !== "betterTtv") return [emotes];
  return [
    emotes,
    ...BETTER_TTV_ROWS.map(([option, label, description]) => ({
      label,
      description,
      checked: () => betterTtv(option),
      onChange: (on: boolean) => setBetterTtv(option, on),
    })),
  ];
}

export default function ProviderCard(props: { provider: ExternalProvider }) {
  return (
    <Card>
      <CardLabel>{PROVIDER_NAMES[props.provider]}</CardLabel>
      <For each={rows(props.provider)}>
        {(row) => (
          <FormRow
            label={t(row.label)}
            description={t(row.description)}
            keywords={[PROVIDER_NAMES[props.provider]]}
          >
            <Toggle
              label={t(row.label)}
              checked={row.checked()}
              onChange={row.onChange}
            />
          </FormRow>
        )}
      </For>
    </Card>
  );
}
