import { t } from "../../shared/i18n/index.ts";
import Segmented from "../../kit/Segmented.tsx";
import type { LiveOrderPlace } from "../../shared/liveOrder.ts";
import { liveOrder, setLiveOrder } from "../preferences/index.ts";

export default function LiveOrderSwitch(props: { place: LiveOrderPlace }) {
  return (
    <Segmented
      label={t("CHANNELS_ORDER_LABEL")}
      value={liveOrder(props.place)}
      options={[
        { value: "recommended", label: t("CHANNELS_ORDER_RECOMMENDED_LABEL") },
        { value: "viewers", label: t("CHANNELS_ORDER_VIEWERS_LABEL") },
      ]}
      onChange={(order) => setLiveOrder(props.place, order)}
    />
  );
}
