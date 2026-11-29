import { type JSX, Show } from "solid-js";
import SectionLabel from "../../kit/SectionLabel.tsx";

type Props = {
  children: string;
  action?: JSX.Element;
  inset?: boolean;
};

export default function CardTitle(props: Props) {
  return (
    <div
      class={`flex flex-wrap items-center justify-between gap-x-3 gap-y-2 min-h-11 py-2 ${
        props.inset === false ? "" : "px-4"
      }`}
    >
      <SectionLabel tight>{props.children}</SectionLabel>
      <Show when={props.action}>
        <div class="shrink-0">{props.action}</div>
      </Show>
    </div>
  );
}
