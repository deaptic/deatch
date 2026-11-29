import { commands } from "./bindings.ts";
import type { SetHardwareAccelerationParams } from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export async function setHardwareAcceleration(
  params: SetHardwareAccelerationParams,
): Promise<void> {
  await invokeCommand(commands.setHardwareAcceleration, [params]);
}
