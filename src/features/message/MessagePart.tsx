import { For, Show } from "solid-js";
import { type EmoteMap, type CheermoteMap } from "../emotes/index.ts";
import TextLink from "../../kit/TextLink.tsx";
import Thumbnail from "../../kit/Thumbnail.tsx";
import { previews } from "../previews/index.ts";
import Cheermote from "./Cheermote.tsx";
import InlineEmote from "./InlineEmote.tsx";
import type { Piece } from "./pieces.ts";
import { modifierClasses } from "./modifiers.ts";
import { type UserActions, userLink, userLinkHover } from "./userLink.ts";

export type MessagePartContext = UserActions & {
  emotes: EmoteMap;
  cheermotes: CheermoteMap;
  you?: string;
};

export default function MessagePart(
  props: MessagePartContext & { piece: Piece },
) {
  const piece = props.piece;
  switch (piece.kind) {
    case "text":
      return piece.text;
    case "link":
      return (
        <TextLink breakAll onOpen={() => previews.open(piece.url)}>
          {piece.url}
        </TextLink>
      );
    case "emote": {
      const effects = modifierClasses(piece.modifiers);
      return (
        <Show
          when={piece.overlays.length || piece.modifiers.length}
          fallback={
            <InlineEmote url={piece.emote.url} name={piece.emote.name} />
          }
        >
          <span
            class={`inline-grid place-items-center align-middle ${effects.frame}`}
          >
            <InlineEmote
              url={piece.emote.url}
              name={piece.emote.name}
              effects={effects.image}
              stacked
            />
            <For each={piece.overlays}>
              {(overlay) => (
                <InlineEmote
                  url={overlay.url}
                  name={overlay.name}
                  effects={effects.image}
                  stacked
                />
              )}
            </For>
          </span>
        </Show>
      );
    }
    case "fragment":
      return <FragmentPart frag={piece.frag} {...props} />;
  }
}

function FragmentPart(
  props: MessagePartContext & {
    frag: Extract<Piece, { kind: "fragment" }>["frag"];
  },
) {
  const frag = props.frag;
  switch (frag.type) {
    case "cheermote":
      return (
        <Cheermote
          text={frag.text}
          prefix={frag.prefix}
          bits={frag.bits}
          cheermotes={props.cheermotes}
        />
      );
    case "gif":
      return (
        <span class="block my-1">
          <Thumbnail
            src={frag.url}
            alt={frag.text}
            tip={frag.text}
            shape="native"
            fit="media"
          />
        </span>
      );
    case "mention":
      return (
        <span
          class={`${userLinkHover(props)} ${
            frag.user_login.toLowerCase() === props.you?.toLowerCase()
              ? "text-accent-ink font-semibold"
              : "text-ink font-medium"
          }`}
          {...userLink(() => ({ login: frag.user_login }), props)}
        >
          {frag.text}
        </span>
      );
  }
}
