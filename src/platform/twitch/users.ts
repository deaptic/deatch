import { commands } from "../bindings.ts";
import type { GetUsersParams, User } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getUsers(params: GetUsersParams): Promise<User[]> {
  return invokeCommand(commands.getUsers, [params]);
}
