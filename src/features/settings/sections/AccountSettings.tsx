import { Show } from "solid-js";
import { t } from "../../../shared/i18n/index.ts";
import Page from "../../../kit/Page.tsx";
import Card from "../../../kit/Card.tsx";
import CardLabel from "../../../kit/CardLabel.tsx";
import FormRow from "../../../kit/FormRow.tsx";
import Toggle from "../../../kit/Toggle.tsx";
import { BlockedUsersCard } from "../../blocks/index.ts";
import { NotesCard } from "../../user-card/index.ts";
import { LiveOrderSwitch } from "../../channels/index.ts";
import { user } from "../../users/index.ts";
import {
  setSystemJoinFollowedChats,
  systemJoinFollowedChats,
} from "../../preferences/index.ts";

export default function AccountSettings() {
  return (
    <Page title={t("SETTINGS_ACCOUNT_TITLE")}>
      <Show when={user()}>
        {(u) => (
          <Card>
            <CardLabel>{t("SETTINGS_ACCOUNT_SIGNED_IN_TITLE")}</CardLabel>
            <FormRow label={u().displayName} description={u().login} />
          </Card>
        )}
      </Show>
      <Card>
        <CardLabel>{t("SETTINGS_ACCOUNT_CHANNELS_TITLE")}</CardLabel>
        <FormRow
          label={t("SETTINGS_ACCOUNT_LIVE_ORDER_LABEL")}
          description={t("SETTINGS_ACCOUNT_LIVE_ORDER_DESCRIPTION")}
        >
          <LiveOrderSwitch place="rail" />
        </FormRow>
        <FormRow
          label={t("SETTINGS_ACCOUNT_JOIN_CHATS_LABEL")}
          description={t("SETTINGS_ACCOUNT_JOIN_CHATS_DESCRIPTION")}
        >
          <Toggle
            label={t("SETTINGS_ACCOUNT_JOIN_CHATS_LABEL")}
            checked={systemJoinFollowedChats()}
            onChange={setSystemJoinFollowedChats}
          />
        </FormRow>
      </Card>
      <NotesCard />
      <BlockedUsersCard />
    </Page>
  );
}
