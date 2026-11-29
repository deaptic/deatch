import { commands } from "../bindings.ts";
import type { BroadcasterParams, Cheermote } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getCheermotes(params: BroadcasterParams): Promise<Cheermote[]> {
  return invokeCommand(commands.getCheermotes, [params]);
}
