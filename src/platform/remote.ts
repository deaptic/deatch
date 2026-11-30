import { commands } from "./bindings.ts";
import type { RemoteConfig, ReportsParams } from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export function remoteGetConfig(): Promise<RemoteConfig> {
  return invokeCommand(commands.remoteGetConfig, []);
}

export async function reportsSetEnabled(params: ReportsParams): Promise<void> {
  await invokeCommand(commands.reportsSetEnabled, [params]);
}
