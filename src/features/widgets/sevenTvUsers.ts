import { rememberCosmetic, rememberEntitlement } from "../cosmetics/index.ts";
import { setPersonalSet } from "../emotes/index.ts";
import type { SevenTvWidgetUser } from "./model.ts";

export function rememberSevenTvUser(user: SevenTvWidgetUser): void {
  const { userId, badge, paint, emotes } = user;
  const own = (kind: "badge" | "paint" | "emoteSet", granted: boolean) =>
    rememberEntitlement({
      userId,
      kind,
      refId: `${kind}:${userId}`,
      granted,
    });
  if (badge) {
    rememberCosmetic({
      cosmetic: { kind: "badge", id: `badge:${userId}`, ...badge },
    });
  }
  if (paint) {
    rememberCosmetic({
      cosmetic: { kind: "paint", id: `paint:${userId}`, style: paint },
    });
  }
  if (emotes.length > 0) setPersonalSet(`emoteSet:${userId}`, emotes);
  own("badge", Boolean(badge));
  own("paint", Boolean(paint));
  own("emoteSet", emotes.length > 0);
}
