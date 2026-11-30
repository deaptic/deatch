import { createEffect, on, Show } from "solid-js";
import { t } from "../../shared/i18n/index.ts";
import type { PromoId, PromoPlace } from "../../shared/promos.ts";
import { dismissPromo, promoDismissed } from "../preferences/index.ts";
import PromoCard from "../../kit/PromoCard.tsx";
import { REGISTRY } from "./registry.ts";
import type { Promo } from "./types.ts";
import { handledAt, markHandled } from "./timing.ts";
import { restOver } from "./usage.ts";
import { usage } from "../usage/index.ts";

const REST_DAYS = 3;

const BY_PLACE = Map.groupBy(
  Object.entries(REGISTRY) as [PromoId, Promo][],
  ([, promo]) => promo.place,
);

function handle(id: PromoId) {
  dismissPromo(id);
  markHandled();
}

export default function PromoSlot(props: { place: PromoPlace }) {
  const current = () =>
    restOver(handledAt(), Date.now(), REST_DAYS)
      ? (BY_PLACE.get(props.place) ?? []).find(
          ([id, promo]) => !promoDismissed(id) && (promo.shows?.() ?? true),
        )
      : undefined;
  createEffect(
    on(
      () => current()?.[0],
      (id) => {
        if (id) usage.markLabeled("promo.shown", id);
      },
    ),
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
              usage.markLabeled("promo.clicked", id);
              promo.action.run();
              handle(id);
            },
          }}
          dismiss={{
            label: t("PROMO_DISMISS_LABEL"),
            onClick: () => {
              usage.markLabeled("promo.dismissed", id);
              handle(id);
            },
          }}
        />
      )}
    </Show>
  );
}
