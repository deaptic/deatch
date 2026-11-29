import { commands } from "../bindings.ts";
import type {
  BroadcasterParams,
  ChattersPage,
  GetChattersParams,
  UserRef,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getChatters(params: GetChattersParams): Promise<ChattersPage> {
  return invokeCommand(commands.getChatters, [params]);
}

export function getChannelModerators(
  params: BroadcasterParams,
): Promise<UserRef[]> {
  return invokeCommand(commands.getChannelModerators, [params]);
}

export function getChannelVips(params: BroadcasterParams): Promise<UserRef[]> {
  return invokeCommand(commands.getChannelVips, [params]);
}
