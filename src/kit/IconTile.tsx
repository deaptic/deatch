import type { JSX } from "solid-js";

export type TileTone = "accent" | "positive" | "caution";
type Size = "md" | "lg";

const TONES: Record<TileTone, string> = {
  accent: "bg-accent-soft text-accent-ink",
  positive: "bg-positive-soft text-positive",
  caution: "bg-caution-soft text-caution",
};

const SIZES: Record<Size, string> = {
  md: "size-9 rounded-md [&>svg]:size-4.5",
  lg: "size-10 rounded-xs [&>svg]:size-5",
};

type Props = {
  active?: TileTone | false;
  color?: string | null;
  size?: Size;
  children: JSX.Element;
};

export default function IconTile(props: Props) {
  return (
    <span
      class={`grid shrink-0 place-items-center transition-colors duration-snap ${
        SIZES[props.size ?? "lg"]
      } ${
        props.color
          ? "bg-(--tile) text-on-accent"
          : props.active
            ? TONES[props.active]
            : "bg-raised text-ink-soft group-not-disabled:group-hover:bg-overlay group-not-disabled:group-hover:text-ink"
      }`}
      style={props.color ? { "--tile": props.color } : undefined}
    >
      {props.children}
    </span>
  );
}
