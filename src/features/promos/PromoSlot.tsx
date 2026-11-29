import { Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import type { PromoId, PromoPlace } from "../../shared/promos.ts";
import { dismissPromo, promoDismissed } from "../preferences/index.ts";
import PromoCard from "../../kit/PromoCard.tsx";
import { REGISTRY } from "./registry.ts";
import type { Promo } from "./types.ts";

const BY_PLACE = Map.groupBy(
  Object.entries(REGISTRY) as [PromoId, Promo][],
  ([, promo]) => promo.place,
);

export default function PromoSlot(props: { place: PromoPlace }) {
  const current = () =>
    (BY_PLACE.get(props.place) ?? []).find(
      ([id, promo]) => !promoDismissed(id) && (promo.shows?.() ?? true),
    );
  return (
    <Show when={current()} keyed>
      {([id, promo]) => (
        <PromoCard
          title={t(promo.title)}
          description={t(promo.description)}
          action={{
            label: t(promo.action.label),
            onClick: () => {
              promo.action.run();
              dismissPromo(id);
            },
          }}
          dismiss={{
            label: t("PROMO_DISMISS_LABEL"),
            onClick: () => dismissPromo(id),
          }}
        />
      )}
    </Show>
  );
}
