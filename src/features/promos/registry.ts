import type { PromoId } from "../../shared/promos.ts";
import { user } from "../users/index.ts";
import { systemJoinFollowedChats } from "../preferences/index.ts";
import JoinChats from "./views/JoinChats.tsx";
import type { Promo } from "./types.ts";

export const REGISTRY: Record<PromoId, Promo> = {
  joinChats: {
    place: "home",
    shows: () => !!user() && !systemJoinFollowedChats(),
    view: JoinChats,
  },
};
