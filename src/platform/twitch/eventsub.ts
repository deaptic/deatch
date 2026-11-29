import { commands } from "../bindings.ts";
import type { SetChannelsParams } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export async function setEventsubChannels(
  params: SetChannelsParams,
): Promise<void> {
  await invokeCommand(commands.setEventsubChannels, [params]);
}
