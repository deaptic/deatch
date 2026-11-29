import { prefs, setPrefs } from "./core.ts";
import { PROMOS, type PromoId } from "../../shared/promos.ts";
import { fromKeys } from "../../shared/fromKeys.ts";

export const promoDismissed = (id: PromoId): boolean => prefs.promos[id];

export function dismissPromo(id: PromoId) {
  setPrefs("promos", id, true);
}

export function resetPromos() {
  setPrefs(
    "promos",
    fromKeys(PROMOS, () => false),
  );
}
