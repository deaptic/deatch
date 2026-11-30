import { commands } from "./bindings.ts";
import type {
  RemoteConfig,
  ReportsPageParams,
  ReportsParams,
} from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export function remoteGetConfig(): Promise<RemoteConfig> {
  return invokeCommand(commands.remoteGetConfig, []);
}

export async function reportsSetEnabled(params: ReportsParams): Promise<void> {
  await invokeCommand(commands.reportsSetEnabled, [params]);
}

export async function reportsSetPage(params: ReportsPageParams): Promise<void> {
  await invokeCommand(commands.reportsSetPage, [params]);
}
