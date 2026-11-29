export const LIVE_ORDERS = ["recommended", "viewers"] as const;
export type LiveOrder = (typeof LIVE_ORDERS)[number];

export const LIVE_ORDER_PLACES = ["home", "explore", "rail"] as const;
export type LiveOrderPlace = (typeof LIVE_ORDER_PLACES)[number];
