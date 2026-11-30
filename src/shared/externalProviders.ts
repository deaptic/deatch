export const EXTERNAL_PROVIDERS = [
  "sevenTv",
  "betterTtv",
  "frankerFaceZ",
] as const;

export type ExternalProvider = (typeof EXTERNAL_PROVIDERS)[number];
