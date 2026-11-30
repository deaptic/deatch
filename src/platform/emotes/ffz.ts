import { commands } from "../bindings.ts";
import type {
  BroadcasterLoginParams,
  BroadcasterParams,
  EmoteEntry,
  FfzBadges,
  FfzRoomBadges,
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

export function ffzGetRoomBadges(
  params: BroadcasterParams,
): Promise<FfzRoomBadges> {
  return invokeCommand(commands.ffzGetRoomBadges, [params]);
}

export function ffzGetBadges(): Promise<FfzBadges> {
  return invokeCommand(commands.ffzGetBadges, []);
}
