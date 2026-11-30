import { createStore, reconcile } from "solid-js/store";
import type { BttvUserUpdated } from "../../shared/types/index.ts";

const [byUser, setByUser] = createStore<
  Record<string, BttvUserUpdated | undefined>
>({});

export const bttvUser = (userId: string): BttvUserUpdated | undefined =>
  byUser[userId];

export function rememberBttvUser(user: BttvUserUpdated): void {
  setByUser(user.userId, reconcile(user));
}
