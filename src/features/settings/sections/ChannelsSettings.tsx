import { t } from "../../../shared/i18n/index.ts";
import Page from "../../../kit/Page.tsx";
import Card from "../../../kit/Card.tsx";
import CardLabel from "../../../kit/CardLabel.tsx";
import FormRow from "../../../kit/FormRow.tsx";
import Toggle from "../../../kit/Toggle.tsx";
import { LiveOrderSwitch } from "../../channels/index.ts";
import {
  setSystemJoinFollowedChats,
  systemJoinFollowedChats,
} from "../../preferences/index.ts";

export default function ChannelsSettings() {
  return (
    <Page title={t("SETTINGS_CHANNELS_TITLE")}>
      <Card>
        <CardLabel>{t("SETTINGS_CHANNELS_FOLLOWED_TITLE")}</CardLabel>
        <FormRow
          label={t("SETTINGS_CHANNELS_LIVE_ORDER_LABEL")}
          description={t("SETTINGS_CHANNELS_LIVE_ORDER_DESCRIPTION")}
        >
          <LiveOrderSwitch place="rail" />
        </FormRow>
        <FormRow
          label={t("SETTINGS_CHANNELS_JOIN_CHATS_LABEL")}
          description={t("SETTINGS_CHANNELS_JOIN_CHATS_DESCRIPTION")}
        >
          <Toggle
            label={t("SETTINGS_CHANNELS_JOIN_CHATS_LABEL")}
            checked={systemJoinFollowedChats()}
            onChange={setSystemJoinFollowedChats}
          />
        </FormRow>
      </Card>
    </Page>
  );
}
