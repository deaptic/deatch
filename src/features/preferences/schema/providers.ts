import { bool, object, type Value } from "./fields.ts";

export const PROVIDERS = object({
  sevenTv: object({
    emotes: bool(true),
    badges: bool(false),
    paints: bool(false),
  }),
  betterTtv: object({
    emotes: bool(true),
    badges: bool(false),
    nameEffects: bool(false),
    personalEmotes: bool(false),
  }),
  frankerFaceZ: object({
    emotes: bool(true),
    badges: bool(false),
    roomBadges: bool(false),
  }),
});

export type ProvidersPreferences = Value<typeof PROVIDERS>;
