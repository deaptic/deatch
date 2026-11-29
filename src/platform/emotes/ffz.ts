import { commands } from "../bindings.ts";
import type {
  BroadcasterLoginParams,
  EmoteEntry,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function ffzGetGlobalEmotes(): Promise<EmoteEntry[]> {
  return invokeCommand(commands.ffzGetGlobalEmotes, []);
}

export function ffzGetChannelEmotes(
  params: BroadcasterLoginParams,
): Promise<EmoteEntry[]> {
  return invokeCommand(commands.ffzGetChannelEmotes, [params]);
}
