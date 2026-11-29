import * as autostart from "@tauri-apps/plugin-autostart";
import { invokeCommand } from "./invoke.ts";

const commands = {
  isAutostartEnabled: () => autostart.isEnabled(),
  setAutostart: (enabled: boolean) =>
    enabled ? autostart.enable() : autostart.disable(),
};

export function isAutostartEnabled(): Promise<boolean> {
  return invokeCommand(commands.isAutostartEnabled, []);
}

export function setAutostart(enabled: boolean): Promise<void> {
  return invokeCommand(commands.setAutostart, [enabled]);
}
