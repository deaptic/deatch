import { commands } from "../bindings.ts";
import type {
  BroadcasterParams,
  EmoteEntry,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function bttvGetGlobalEmotes(): Promise<EmoteEntry[]> {
  return invokeCommand(commands.bttvGetGlobalEmotes, []);
}

export function bttvGetChannelEmotes(
  params: BroadcasterParams,
): Promise<EmoteEntry[]> {
  return invokeCommand(commands.bttvGetChannelEmotes, [params]);
}
