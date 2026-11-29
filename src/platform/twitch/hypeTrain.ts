import { commands } from "../bindings.ts";
import type { BroadcasterParams, HypeTrain } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getHypeTrain(
  params: BroadcasterParams,
): Promise<HypeTrain | null> {
  return invokeCommand(commands.getHypeTrain, [params]);
}
