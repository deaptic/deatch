import { setHardwareAcceleration as save } from "../../platform/graphics.ts";
import { setSystemHardwareAcceleration } from "../preferences/index.ts";
import { exit } from "../exit/index.ts";

export async function setHardwareAcceleration(enabled: boolean): Promise<void> {
  await save({ enabled });
  setSystemHardwareAcceleration(enabled);
  await exit.relaunch();
}
