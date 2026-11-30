import type { EmoteEntry } from "../../shared/types/index.ts";

export const MODIFIERS = [
  "w!",
  "h!",
  "v!",
  "z!",
  "c!",
  "l!",
  "r!",
  "p!",
  "s!",
] as const;

const FFZ_MODIFIERS = [
  "ffzW",
  "ffzX",
  "ffzY",
  "ffzCursed",
  "ffzRainbow",
  "ffzHyper",
  "ffzSpin",
  "ffzBounce",
  "ffzJam",
  "ffzSlide",
  "ffzArrive",
  "ffzLeave",
] as const;

export type Modifier =
  | (typeof MODIFIERS)[number]
  | (typeof FFZ_MODIFIERS)[number];

const FFZ_CDN = "https://cdn.frankerfacez.com/";

export const isModifier = (
  token: string,
): token is (typeof MODIFIERS)[number] =>
  (MODIFIERS as readonly string[]).includes(token);

export function ffzModifier(emote: EmoteEntry): Modifier | undefined {
  return emote.url.startsWith(FFZ_CDN)
    ? FFZ_MODIFIERS.find((name) => name === emote.name)
    : undefined;
}

const IMAGE: Partial<Record<Modifier, string>> = {
  "w!": "emote-wide",
  "h!": "emote-flip-x",
  "v!": "emote-flip-y",
  "c!": "emote-cursed",
  "l!": "emote-rotate-left",
  "r!": "emote-rotate-right",
  ffzW: "emote-wide",
  ffzX: "emote-flip-x",
  ffzY: "emote-flip-y",
  ffzCursed: "emote-cursed",
};

const MOTION: Partial<Record<Modifier, string[]>> = {
  "p!": ["party"],
  "s!": ["shake"],
  ffzRainbow: ["party"],
  ffzHyper: ["party", "shake"],
  ffzSpin: ["spin"],
  ffzBounce: ["bounce"],
  ffzJam: ["jam"],
  ffzSlide: ["slide"],
  ffzArrive: ["slide"],
  ffzLeave: ["slide"],
};

const MOTION_CLASSES: Record<string, string> = {
  party: "emote-party",
  shake: "emote-shake",
  spin: "emote-spin",
  bounce: "emote-bounce",
  jam: "emote-jam",
  slide: "emote-slide",
};

function motion(modifiers: readonly Modifier[]): string {
  const moves = new Set(modifiers.flatMap((m) => MOTION[m] ?? []));
  if (moves.has("party") && moves.has("shake")) return "emote-party-shake";
  const first = Object.keys(MOTION_CLASSES).find((move) => moves.has(move));
  return first ? MOTION_CLASSES[first]! : "";
}

export function modifierClasses(modifiers: readonly Modifier[]) {
  const image = [...modifiers.map((m) => IMAGE[m] ?? ""), motion(modifiers)];
  return {
    image: [...new Set(image.filter(Boolean))].join(" "),
    frame: modifiers.includes("z!") ? "emote-zero-space" : "",
  };
}
