export const PROMOS = ["joinChats"] as const;
export type PromoId = (typeof PROMOS)[number];

export type PromoPlace = "home";
