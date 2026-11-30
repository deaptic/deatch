import { For } from "solid-js";
import type { Fragment } from "../feed/index.ts";
import { providerSetting } from "../preferences/index.ts";
import { messagePieces } from "./pieces.ts";
import MessagePart, { type MessagePartContext } from "./MessagePart.tsx";

type Props = MessagePartContext & { fragments: Fragment[] };

export default function MessageText(props: Props) {
  return (
    <For
      each={messagePieces(
        props.fragments,
        props.emotes,
        providerSetting("betterTtv", "emotes"),
      )}
    >
      {(piece) => <MessagePart piece={piece} {...props} />}
    </For>
  );
}
