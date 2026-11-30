import type { EmoteEntry } from "../../shared/types/index.ts";
import { isModifier, type Modifier } from "./modifiers.ts";

export type Segment =
  | { kind: "text"; text: string }
  | { kind: "emote"; emote: EmoteEntry }
  | { kind: "link"; url: string }
  | { kind: "modifier"; modifier: Modifier };

const URL_RE = /^https?:\/\/\S+$/;

export const linksIn = (text: string): string[] =>
  text.split(/\s+/).filter((token) => URL_RE.test(token));

export function textSegments(
  text: string,
  emotes: Record<string, EmoteEntry>,
  modifiers = false,
): Segment[] {
  const segments: Segment[] = [];
  let plain = "";
  for (const token of text.split(/(\s+)/)) {
    const emote = emotes[token];
    const modifier = modifiers && !emote && isModifier(token);
    const isLink = !emote && !modifier && URL_RE.test(token);
    if (!emote && !modifier && !isLink) {
      plain += token;
      continue;
    }
    if (plain) segments.push({ kind: "text", text: plain });
    plain = "";
    if (modifier) {
      segments.push({ kind: "modifier", modifier: token });
      continue;
    }
    segments.push(
      emote ? { kind: "emote", emote } : { kind: "link", url: token },
    );
  }
  if (plain) segments.push({ kind: "text", text: plain });
  return segments;
}
