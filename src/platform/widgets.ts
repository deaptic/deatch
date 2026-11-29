import { commands } from "./bindings.ts";
import type { PublishParams, RetainParams } from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export async function widgetsPublish(params: PublishParams): Promise<void> {
  await invokeCommand(commands.widgetsPublish, [params]);
}

export async function widgetsRetain(params: RetainParams): Promise<void> {
  await invokeCommand(commands.widgetsRetain, [params]);
}

export function widgetsAddress(): Promise<string> {
  return invokeCommand(commands.widgetsAddress, []);
}
