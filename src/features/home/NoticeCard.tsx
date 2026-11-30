import { Info } from "lucide-solid";
import { Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import Card from "../../kit/Card.tsx";
import Banner from "../../kit/Banner.tsx";
import Button from "../../kit/Button.tsx";
import { appLanguage } from "../preferences/index.ts";
import { dismissNotice, notice } from "../remote/index.ts";

export default function NoticeCard() {
  return (
    <Show when={notice()}>
      {(shown) => (
        <Card>
          <Banner
            icon={<Info />}
            title={appLanguage() === "fi" ? shown().fi : shown().en}
            actions={
              <Button variant="ghost" size="sm" onClick={dismissNotice}>
                {t("HOME_NOTICE_DISMISS_LABEL")}
              </Button>
            }
          />
        </Card>
      )}
    </Show>
  );
}
