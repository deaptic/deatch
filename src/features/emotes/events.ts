import { listenApp, unlistenAll } from "../../platform/listen.ts";
import * as load from "./load.ts";
import * as personal from "./personal.ts";
import * as sevenTv from "./sevenTv.ts";

export function start(): () => void {
  return unlistenAll([
    listenApp("emoteSetUpdated", sevenTv.applyUpdate),
    listenApp("sevenTvReconnected", sevenTv.refresh),
    listenApp("bttvEmotesChanged", load.applyBttvChange),
    listenApp("bttvReconnected", load.refreshBttv),
    listenApp("bttvUserUpdated", personal.update),
  ]);
}
