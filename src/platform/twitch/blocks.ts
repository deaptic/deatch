import { commands } from "../bindings.ts";
import type { BlockParams, UserRef } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getBlockedUsers(): Promise<UserRef[]> {
  return invokeCommand(commands.getBlockedUsers, []);
}

export async function blockUser(params: BlockParams): Promise<void> {
  await invokeCommand(commands.blockUser, [params]);
}

export async function unblockUser(params: BlockParams): Promise<void> {
  await invokeCommand(commands.unblockUser, [params]);
}
