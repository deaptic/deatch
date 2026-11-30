import { defaultWindowIcon } from "@tauri-apps/api/app";
import { commands as backend } from "./bindings.ts";
import { invokeCommand } from "./invoke.ts";
import type { TrayParams } from "../shared/types/index.ts";

export type IconPixels = { rgba: Uint8Array; width: number; height: number };

const commands = {
  trayBaseIcon: async (): Promise<IconPixels | null> => {
    const icon = await defaultWindowIcon();
    return icon ? { rgba: await icon.rgba(), ...(await icon.size()) } : null;
  },
};

export async function updateTray(params: TrayParams): Promise<void> {
  await invokeCommand(backend.trayUpdate, [params]);
}

export async function setTrayIcon(
  png: Uint8Array | null,
  tooltip: string,
): Promise<void> {
  await invokeCommand(backend.traySetIcon, [
    { tooltip, png: png ? Array.from(png) : null },
  ]);
}

export function trayBaseIcon(): Promise<IconPixels | null> {
  return invokeCommand(commands.trayBaseIcon, []);
}
