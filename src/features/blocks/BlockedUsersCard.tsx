import { t } from "../../shared/i18n/index.ts";
import * as blocks from "./store.ts";
import { blocked } from "./store.ts";
import Button from "../../kit/Button.tsx";
import FormRow from "../../kit/FormRow.tsx";
import ListCard from "../../kit/ListCard.tsx";

export default function BlockedUsersCard() {
  const sorted = () =>
    blocked().toSorted((a, b) => a.login.localeCompare(b.login));
  return (
    <ListCard
      title={t("SETTINGS_ACCOUNT_BLOCKED_TITLE")}
      empty={t("SETTINGS_ACCOUNT_BLOCKED_EMPTY")}
      items={sorted()}
      textOf={(user) => `${user.displayName} ${user.login}`}
    >
      {(user) => (
        <FormRow label={user.displayName}>
          <Button
            variant="neutral"
            size="sm"
            onClick={() => blocks.unblock(user.id).catch(() => {})}
          >
            {t("SETTINGS_ACCOUNT_UNBLOCK_LABEL")}
          </Button>
        </FormRow>
      )}
    </ListCard>
  );
}
