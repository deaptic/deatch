import { commands } from "../bindings.ts";
import type { BroadcasterParams } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getFollowerCount(
  params: BroadcasterParams,
): Promise<number | null> {
  return invokeCommand(commands.getFollowerCount, [params]);
}
