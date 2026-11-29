export const PROMOS = ["joinChats"] as const;
export type PromoId = (typeof PROMOS)[number];

export const PROMO_PLACES = ["home"] as const;
export type PromoPlace = (typeof PROMO_PLACES)[number];
