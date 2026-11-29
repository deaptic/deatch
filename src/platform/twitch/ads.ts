import { commands } from "../bindings.ts";
import type {
  AdSchedule,
  BroadcasterParams,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getAdSchedule(
  params: BroadcasterParams,
): Promise<AdSchedule | null> {
  return invokeCommand(commands.getAdSchedule, [params]);
}

export async function snoozeNextAd(params: BroadcasterParams): Promise<void> {
  await invokeCommand(commands.snoozeNextAd, [params]);
}
