import { listenApp, unlistenAll } from "../../platform/listen.ts";
import { rememberBttvUser } from "./bttvUsers.ts";
import { rememberCosmetic, rememberEntitlement } from "./sevenTvUsers.ts";

export function start(): () => void {
  return unlistenAll([
    listenApp("bttvUserUpdated", rememberBttvUser),
    listenApp("sevenTvCosmeticCreated", rememberCosmetic),
    listenApp("sevenTvEntitlement", rememberEntitlement),
  ]);
}
