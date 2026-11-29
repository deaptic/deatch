import { Show } from "solid-js";
import { Dynamic } from "solid-js/web";
import type { PromoId, PromoPlace } from "../../shared/promos.ts";
import { dismissPromo, promoDismissed } from "../preferences/index.ts";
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
        <Dynamic component={promo.view} dismiss={() => dismissPromo(id)} />
      )}
    </Show>
  );
}
