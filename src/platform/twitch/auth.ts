import { commands } from "../bindings.ts";
import type { DcfAuthResponse, User } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getDeviceCode(): Promise<DcfAuthResponse> {
  return invokeCommand(commands.getDeviceCode, []);
}

export async function cancelLogin(): Promise<void> {
  await invokeCommand(commands.cancelLogin, []);
}

export async function revokeSession(): Promise<void> {
  await invokeCommand(commands.revokeSession, []);
}

export function restoreSession(): Promise<User | null> {
  return invokeCommand(commands.restoreSession, []);
}
