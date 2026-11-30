import { t } from "../../../shared/i18n/index.ts";
import Card from "../../../kit/Card.tsx";
import CardLabel from "../../../kit/CardLabel.tsx";
import FormRow from "../../../kit/FormRow.tsx";
import Toggle from "../../../kit/Toggle.tsx";
import type { ExternalProvider } from "../../../shared/externalProviders.ts";
import { PROVIDER_NAMES } from "../../emotes/index.ts";
import { Show } from "solid-js";
import {
  betterTtvBadges,
  providerEmotes,
  setBetterTtvBadges,
  setProviderEmotes,
} from "../../preferences/index.ts";

export default function ProviderCard(props: { provider: ExternalProvider }) {
  return (
    <Card>
      <CardLabel>{PROVIDER_NAMES[props.provider]}</CardLabel>
      <FormRow
        label={t("SETTINGS_INTEGRATIONS_EMOTES_LABEL")}
        description={t("SETTINGS_INTEGRATIONS_EMOTES_DESCRIPTION")}
        keywords={[PROVIDER_NAMES[props.provider]]}
      >
        <Toggle
          label={t("SETTINGS_INTEGRATIONS_EMOTES_LABEL")}
          checked={providerEmotes(props.provider)}
          onChange={(on) => setProviderEmotes(props.provider, on)}
        />
      </FormRow>
      <Show when={props.provider === "betterTtv"}>
        <FormRow
          label={t("SETTINGS_INTEGRATIONS_BADGES_LABEL")}
          description={t("SETTINGS_INTEGRATIONS_BADGES_DESCRIPTION")}
          keywords={[PROVIDER_NAMES[props.provider]]}
        >
          <Toggle
            label={t("SETTINGS_INTEGRATIONS_BADGES_LABEL")}
            checked={betterTtvBadges()}
            onChange={setBetterTtvBadges}
          />
        </FormRow>
      </Show>
    </Card>
  );
}
