import type { Component } from "solid-js";
import type { PromoPlace } from "../../shared/promos.ts";

export type PromoViewProps = { dismiss: () => void };

export type Promo = {
  place: PromoPlace;
  shows?: () => boolean;
  view: Component<PromoViewProps>;
};
