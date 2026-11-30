import { providerSetting } from "../preferences/index.ts";
import { bttvUser } from "./bttvUsers.ts";
import { type NameStyle, nameStyle as bttvStyle } from "./nameStyle.ts";
import { sevenTvPaint } from "./sevenTvUsers.ts";

function paintStyle(userId: string): NameStyle | undefined {
  if (!providerSetting("sevenTv", "paints")) return undefined;
  const paint = sevenTvPaint(userId);
  if (!paint) return undefined;
  return {
    class: "name-paint",
    paint: {
      background: paint.background,
      position: paint.position,
      size: paint.size,
      repeat: paint.repeat,
      shadow: paint.shadow ?? undefined,
    },
  };
}

function effectStyle(userId: string): NameStyle | undefined {
  if (!providerSetting("betterTtv", "nameEffects")) return undefined;
  const user = bttvUser(userId);
  return user ? bttvStyle(user.nameEffect, user.nameFont) : undefined;
}

export function nameStyle(userId: string): NameStyle | undefined {
  return paintStyle(userId) ?? effectStyle(userId);
}
