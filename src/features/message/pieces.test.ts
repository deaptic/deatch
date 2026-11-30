import { expect, test } from "vite-plus/test";
import { messagePieces } from "./pieces.ts";

const POG = { name: "Pog", url: "https://cdn/pog", overlay: false };
const RAIN = { name: "RainTime", url: "https://cdn/rain", overlay: true };
const HAT = { name: "TopHat", url: "https://cdn/hat", overlay: true };
const emotes = { Pog: POG, RainTime: RAIN, TopHat: HAT };
const text = (t: string) => [{ type: "text" as const, text: t }];

test("overlay emotes stack on the emote before them", () => {
  expect(
    messagePieces(text("hi Pog RainTime  TopHat ok"), emotes),
  ).toStrictEqual([
    { kind: "text", text: "hi " },
    { kind: "emote", emote: POG, overlays: [RAIN, HAT] },
    { kind: "text", text: " ok" },
  ]);
});

test("an overlay stacks on a Twitch emote from another fragment", () => {
  const pieces = messagePieces(
    [{ type: "emote", text: "Kappa", id: "25" }, ...text(" RainTime")],
    emotes,
  );
  expect(pieces).toHaveLength(1);
  expect(pieces[0]).toMatchObject({
    kind: "emote",
    emote: { name: "Kappa" },
    overlays: [RAIN],
  });
});

test("an overlay with nothing under it shows on its own", () => {
  expect(messagePieces(text("RainTime"), emotes)).toStrictEqual([
    { kind: "emote", emote: RAIN, overlays: [] },
  ]);
  expect(messagePieces(text("Pog hi RainTime"), emotes)).toStrictEqual([
    { kind: "emote", emote: POG, overlays: [] },
    { kind: "text", text: " hi " },
    { kind: "emote", emote: RAIN, overlays: [] },
  ]);
});
