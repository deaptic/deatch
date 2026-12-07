import { commands } from "./bindings.ts";
import type {
  RemoteConfig,
  ReportsPageParams,
  ReportsParams,
  UsageParams,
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

export async function usagePing(params: UsageParams): Promise<void> {
  await invokeCommand(commands.usagePing, [params]);
}

export function usageLastShutdown(): Promise<number | null> {
  return invokeCommand(commands.usageLastShutdown, []);
}

export async function remoteSaveConfig(params: RemoteConfig): Promise<void> {
  await invokeCommand(commands.remoteSaveConfig, [params]);
}
