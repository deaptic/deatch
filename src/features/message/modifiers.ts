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

export type Modifier = (typeof MODIFIERS)[number];

export const isModifier = (token: string): token is Modifier =>
  (MODIFIERS as readonly string[]).includes(token);

const IMAGE: Partial<Record<Modifier, string>> = {
  "w!": "emote-wide",
  "h!": "emote-flip-x",
  "v!": "emote-flip-y",
  "c!": "emote-cursed",
  "l!": "emote-rotate-left",
  "r!": "emote-rotate-right",
};

function motion(modifiers: readonly Modifier[]): string {
  const party = modifiers.includes("p!");
  const shake = modifiers.includes("s!");
  if (party && shake) return "emote-party-shake";
  if (party) return "emote-party";
  return shake ? "emote-shake" : "";
}

export function modifierClasses(modifiers: readonly Modifier[]) {
  const image = [...modifiers.map((m) => IMAGE[m] ?? ""), motion(modifiers)];
  return {
    image: image.filter(Boolean).join(" "),
    frame: modifiers.includes("z!") ? "emote-zero-space" : "",
  };
}
