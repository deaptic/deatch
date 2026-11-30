import { providerSetting } from "../preferences/index.ts";
import { bttvUser } from "./bttvUsers.ts";
import { type NameStyle, nameStyle as styleOf } from "./nameStyle.ts";

export function nameStyle(userId: string): NameStyle | undefined {
  if (!providerSetting("betterTtv", "nameEffects")) return undefined;
  const user = bttvUser(userId);
  return user ? styleOf(user.nameEffect, user.nameFont) : undefined;
}
