import { commands } from "./bindings.ts";
import type { SetActivityParams } from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export async function discordConnect(): Promise<void> {
  await invokeCommand(commands.discordConnect, []);
}

export async function discordDisconnect(): Promise<void> {
  await invokeCommand(commands.discordDisconnect, []);
}

export async function discordSetActivity(
  params: SetActivityParams,
): Promise<void> {
  await invokeCommand(commands.discordSetActivity, [params]);
}
