import type { EmoteEntry } from "../../shared/types/index.ts";
import { emoteUrl } from "../../shared/twitchUrl.ts";
import type { Fragment } from "../feed/index.ts";
import { joinLinkMentions } from "./linkMentions.ts";
import { type Segment, textSegments } from "./textSegments.ts";

export type Piece =
  | { kind: "text"; text: string }
  | { kind: "link"; url: string }
  | { kind: "emote"; emote: EmoteEntry; overlays: EmoteEntry[] }
  | { kind: "fragment"; frag: Exclude<Fragment, { type: "text" | "emote" }> };

type Part = Segment | Extract<Piece, { kind: "fragment" }>;

function partsOf(frag: Fragment, emotes: Record<string, EmoteEntry>): Part[] {
  switch (frag.type) {
    case "text":
      return textSegments(frag.text, emotes);
    case "emote": {
      const emote = { name: frag.text, url: emoteUrl(frag.id), overlay: false };
      return [{ kind: "emote", emote }];
    }
    default:
      return [{ kind: "fragment", frag }];
  }
}

function stackUnder(pieces: Piece[]): Extract<Piece, { kind: "emote" }> | null {
  const last = pieces.at(-1);
  if (last?.kind === "emote") return last;
  const before = pieces.at(-2);
  if (last?.kind !== "text" || last.text.trim() || before?.kind !== "emote") {
    return null;
  }
  pieces.pop();
  return before;
}

export function messagePieces(
  fragments: Fragment[],
  emotes: Record<string, EmoteEntry>,
): Piece[] {
  const pieces: Piece[] = [];
  for (const frag of joinLinkMentions(fragments)) {
    for (const part of partsOf(frag, emotes)) {
      if (part.kind !== "emote") {
        pieces.push(part);
        continue;
      }
      const base = part.emote.overlay ? stackUnder(pieces) : null;
      if (base) base.overlays.push(part.emote);
      else pieces.push({ kind: "emote", emote: part.emote, overlays: [] });
    }
  }
  return pieces;
}
