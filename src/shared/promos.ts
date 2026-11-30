export const PROMOS = ["joinChats", "feedback"] as const;
export type PromoId = (typeof PROMOS)[number];

export type PromoPlace = "home";
