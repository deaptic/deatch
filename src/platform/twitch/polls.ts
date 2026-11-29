import { commands } from "../bindings.ts";
import type {
  BroadcasterParams,
  CreatePollParams,
  EndPollParams,
  Poll,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getActivePoll(params: BroadcasterParams): Promise<Poll | null> {
  return invokeCommand(commands.getActivePoll, [params]);
}

export async function createPoll(params: CreatePollParams): Promise<void> {
  await invokeCommand(commands.createPoll, [params]);
}

export async function endPoll(params: EndPollParams): Promise<void> {
  await invokeCommand(commands.endPoll, [params]);
}
