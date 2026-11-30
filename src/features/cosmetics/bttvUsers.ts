import { createStore, reconcile } from "solid-js/store";
import type { BttvUserUpdated } from "../../shared/types/index.ts";
import { listenApp, unlistenAll } from "../../platform/listen.ts";

const [byUser, setByUser] = createStore<
  Record<string, BttvUserUpdated | undefined>
>({});

export const bttvUser = (userId: string): BttvUserUpdated | undefined =>
  byUser[userId];

export function rememberBttvUser(user: BttvUserUpdated): void {
  setByUser(user.userId, reconcile(user));
}

export function start(): () => void {
  return unlistenAll([listenApp("bttvUserUpdated", rememberBttvUser)]);
}
