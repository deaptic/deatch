import { prefs, setPrefs } from "./core.ts";
import type { LiveOrder, LiveOrderPlace } from "../../shared/liveOrder.ts";

export const liveOrder = (place: LiveOrderPlace): LiveOrder =>
  prefs.liveOrder[place];

export function setLiveOrder(place: LiveOrderPlace, order: LiveOrder) {
  setPrefs("liveOrder", place, order);
}
