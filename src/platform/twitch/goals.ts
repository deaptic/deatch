import { commands } from "../bindings.ts";
import type { BroadcasterParams, Goal } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getGoals(params: BroadcasterParams): Promise<Goal[]> {
  return invokeCommand(commands.getGoals, [params]);
}
