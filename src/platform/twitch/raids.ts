import { commands } from "../bindings.ts";
import type {
  BroadcasterPairParams,
  BroadcasterParams,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export async function startRaid(params: BroadcasterPairParams): Promise<void> {
  await invokeCommand(commands.startRaid, [params]);
}

export async function cancelRaid(params: BroadcasterParams): Promise<void> {
  await invokeCommand(commands.cancelRaid, [params]);
}
