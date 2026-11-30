import type { PromoId } from "../../shared/promos.ts";
import { user } from "../users/index.ts";
import {
  setSystemJoinFollowedChats,
  systemJoinFollowedChats,
} from "../preferences/index.ts";
import { feedback } from "../feedback/index.ts";
import type { Promo } from "./types.ts";
import { usedForDays } from "./usage.ts";
import { firstUsedAt } from "./timing.ts";

const FEEDBACK_AFTER_DAYS = 7;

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
  feedback: {
    place: "home",
    shows: () => usedForDays(firstUsedAt(), Date.now(), FEEDBACK_AFTER_DAYS),
    title: "HOME_FEEDBACK_PROMO_TITLE",
    description: "HOME_FEEDBACK_PROMO_DESCRIPTION",
    action: {
      label: "FEEDBACK_TITLE",
      run: () => feedback.open({ kind: "feature", message: "" }),
    },
  },
};
