import { commands } from "../bindings.ts";
import type {
  BroadcasterUserParams,
  Subscription,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getSubscription(
  params: BroadcasterUserParams,
): Promise<Subscription | null> {
  return invokeCommand(commands.getSubscription, [params]);
}
