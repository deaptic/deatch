import { type JSX, splitProps } from "solid-js";

type Variant = "card" | "tile" | "insetTile";

const VARIANTS: Record<Variant, string> = {
  card: "flex flex-col text-left rounded-lg overflow-hidden bg-surface enabled:hover:bg-raised",
  tile: "flex flex-col items-center gap-2 min-w-0 rounded-md p-2 text-center enabled:hover:bg-surface",
  insetTile:
    "flex flex-col items-center gap-2 min-w-0 rounded-md p-2 text-center enabled:hover:bg-raised",
};

type Props = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant: Variant;
  cursor?: string;
};

export default function CardButton(props: Props) {
  const [local, others] = splitProps(props, ["variant", "cursor", "class"]);
  return (
    <button
      type="button"
      {...others}
      class={`group pressable active:pressed disabled:opacity-40 disabled:cursor-not-allowed ${VARIANTS[local.variant]} ${
        local.cursor ?? "cursor-pointer"
      } ${local.class ?? ""}`}
    />
  );
}
