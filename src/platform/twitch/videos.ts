import { commands } from "../bindings.ts";
import type {
  BroadcasterParams,
  LastStream,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getLastStream(
  params: BroadcasterParams,
): Promise<LastStream | null> {
  return invokeCommand(commands.getLastStream, [params]);
}
