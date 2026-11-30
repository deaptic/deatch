import type { EmoteEntry } from "../../shared/types/index.ts";
import { emoteUrl } from "../../shared/twitchUrl.ts";
import type { Fragment } from "../feed/index.ts";
import { joinLinkMentions } from "./linkMentions.ts";
import { ffzModifier, type Modifier } from "./modifiers.ts";
import { type Segment, textSegments } from "./textSegments.ts";

type EmotePiece = {
  kind: "emote";
  emote: EmoteEntry;
  overlays: EmoteEntry[];
  modifiers: Modifier[];
};

export type Piece =
  | { kind: "text"; text: string }
  | { kind: "link"; url: string }
  | EmotePiece
  | { kind: "fragment"; frag: Exclude<Fragment, { type: "text" | "emote" }> };

type Part = Segment | Extract<Piece, { kind: "fragment" }>;

function partsOf(
  frag: Fragment,
  emotes: Record<string, EmoteEntry>,
  modifiers: boolean,
): Part[] {
  switch (frag.type) {
    case "text":
      return textSegments(frag.text, emotes, modifiers);
    case "emote": {
      const emote = { name: frag.text, url: emoteUrl(frag.id), overlay: false };
      return [{ kind: "emote", emote }];
    }
    default:
      return [{ kind: "fragment", frag }];
  }
}

function stackUnder(pieces: Piece[]): EmotePiece | null {
  const last = pieces.at(-1);
  if (last?.kind === "emote") return last;
  const before = pieces.at(-2);
  if (last?.kind !== "text" || last.text.trim() || before?.kind !== "emote") {
    return null;
  }
  pieces.pop();
  return before;
}

function pushText(pieces: Piece[], text: string): void {
  const last = pieces.at(-1);
  if (last?.kind === "text") last.text += text;
  else pieces.push({ kind: "text", text });
}

export function messagePieces(
  fragments: Fragment[],
  emotes: Record<string, EmoteEntry>,
  modifiers = false,
): Piece[] {
  const pieces: Piece[] = [];
  let held: Modifier[] = [];
  let heldText = "";
  const release = () => {
    if (heldText) pushText(pieces, heldText);
    held = [];
    heldText = "";
  };

  for (const frag of joinLinkMentions(fragments)) {
    for (const part of partsOf(frag, emotes, modifiers)) {
      if (part.kind === "modifier") {
        held.push(part.modifier);
        heldText += part.modifier;
        continue;
      }
      if (part.kind === "text" && held.length > 0 && !part.text.trim()) {
        heldText += part.text;
        continue;
      }
      if (part.kind === "emote" && held.length > 0) {
        pieces.push({
          kind: "emote",
          emote: part.emote,
          overlays: [],
          modifiers: held,
        });
        held = [];
        heldText = "";
        continue;
      }
      release();
      if (part.kind === "text") {
        pushText(pieces, part.text);
        continue;
      }
      if (part.kind !== "emote") {
        pieces.push(part);
        continue;
      }
      const modifier = ffzModifier(part.emote);
      const base = part.emote.overlay || modifier ? stackUnder(pieces) : null;
      if (base && modifier) base.modifiers.push(modifier);
      else if (base) base.overlays.push(part.emote);
      else {
        pieces.push({
          kind: "emote",
          emote: part.emote,
          overlays: [],
          modifiers: [],
        });
      }
    }
  }
  release();
  return pieces;
}
