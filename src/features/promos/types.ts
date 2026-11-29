import type { MessageKey } from "../../shared/i18n/index.ts";
import type { PromoPlace } from "../../shared/promos.ts";

export type Promo = {
  place: PromoPlace;
  shows?: () => boolean;
  title: MessageKey;
  description: MessageKey;
  action: { label: MessageKey; run: () => void };
};
