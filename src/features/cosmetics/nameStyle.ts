const TEXTURES = [
  "iridescence",
  "supernova",
  "glacier",
  "intergalactic",
  "midas",
  "peach",
  "abyss",
  "phoenix",
  "arcane",
  "evergreen",
  "sakura",
  "onyx",
  "crimson",
];

const EFFECTS: Record<string, string> = {
  glow: "name-glow",
  flare: "name-flare",
};

const FONTS: Record<string, string> = {
  formal: "name-font-formal",
  typewriter: "name-font-typewriter",
  comic: "name-font-comic",
};

export type NamePaint = {
  background: string;
  position?: string;
  size?: string;
  repeat?: string;
  shadow?: string;
};

export type NameStyle = { class: string; paint?: NamePaint };

export function nameStyle(
  effect: string | null,
  font: string | null,
): NameStyle | undefined {
  const textured = effect !== null && TEXTURES.includes(effect);
  const classes = [
    textured ? "name-texture" : (EFFECTS[effect ?? ""] ?? ""),
    FONTS[font ?? ""] ?? "",
  ].filter(Boolean);
  if (classes.length === 0) return undefined;
  return {
    class: classes.join(" "),
    paint: textured
      ? {
          background: `url(https://cdn.betterttv.net/assets/username_effects/${effect}.png)`,
        }
      : undefined,
  };
}
