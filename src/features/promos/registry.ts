import type { PromoId } from "../../shared/promos.ts";
import { user } from "../users/index.ts";
import {
  setSystemJoinFollowedChats,
  systemJoinFollowedChats,
} from "../preferences/index.ts";
import type { Promo } from "./types.ts";

export const REGISTRY: Record<PromoId, Promo> = {
  joinChats: {
    place: "home",
    shows: () => !!user() && !systemJoinFollowedChats(),
    title: "HOME_JOIN_CHATS_TITLE",
    description: "HOME_JOIN_CHATS_DESCRIPTION",
    action: {
      label: "HOME_JOIN_CHATS_ACCEPT_LABEL",
      run: () => setSystemJoinFollowedChats(true),
    },
  },
};
