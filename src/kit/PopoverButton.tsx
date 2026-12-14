import { ChevronDown } from "lucide-solid";
import { type JSX, Show } from "solid-js";
import Button from "./Button.tsx";
import Menu from "./Menu.tsx";
import Popover from "./Popover.tsx";
import { createAnchoredToggle } from "./createPopover.ts";
import Transition from "./Transition.tsx";

type Variant = "menu" | "panel";

type Face =
  | { value: string; icon?: undefined }
  | { icon: JSX.Element; value?: undefined };

type Props = Face & {
  label: string;
  variant: Variant;
  align?: "start" | "end";
  fit?: boolean;
  tip?: string | false;
  pressed?: boolean;
  disabled?: boolean;
  children: (close: () => void) => JSX.Element;
};

export default function PopoverButton(props: Props) {
  const { anchor, toggle, close } = createAnchoredToggle(
    props.align ?? "start",
  );
  let button: HTMLButtonElement | undefined;

  return (
    <>
      <Button
        ref={button}
        variant="ghost"
        size="sm"
        icon={props.icon}
        aria-label={props.label}
        data-tip={props.tip === false ? undefined : (props.tip ?? props.label)}
        pressed={props.pressed || anchor() !== null}
        disabled={props.disabled}
        aria-haspopup={props.variant === "menu" ? "menu" : "dialog"}
        aria-expanded={anchor() !== null}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => toggle(button)}
      >
        <Show when={props.value}>
          {(value) => (
            <>
              <span class="tabular-nums">{value()}</span>
              <ChevronDown class="size-3.5 -ml-1 -mr-1 text-ink-faint" />
            </>
          )}
        </Show>
      </Button>
      <Transition when={anchor()}>
        {(a) =>
          props.variant === "menu" ? (
            <Menu
              x={a().x}
              y={a().y}
              align={props.align}
              minWidth={props.fit ? button?.offsetWidth : undefined}
              opener={() => button}
              onClose={close}
            >
              {props.children(close)}
            </Menu>
          ) : (
            <Popover
              x={a().x}
              y={a().y}
              align={props.align}
              opener={() => button}
              onClose={close}
            >
              {props.children(close)}
            </Popover>
          )
        }
      </Transition>
    </>
  );
}
