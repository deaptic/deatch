import { commands } from "../bindings.ts";
import type {
  BroadcasterParams,
  ChannelResult,
  EmoteEntry,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function seventvGetGlobalEmotes(): Promise<EmoteEntry[]> {
  return invokeCommand(commands.seventvGetGlobalEmotes, []);
}

export function seventvGetChannelEmotes(
  params: BroadcasterParams,
): Promise<ChannelResult> {
  return invokeCommand(commands.seventvGetChannelEmotes, [params]);
}
