import { commands } from "./bindings.ts";
import type { AppStats } from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export function getAppStats(): Promise<AppStats> {
  return invokeCommand(commands.getAppStats, []);
}
