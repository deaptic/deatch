import { check } from "@tauri-apps/plugin-updater";
import { invokeCommand } from "./invoke.ts";

export type Update = {
  version: string;
  install: () => Promise<void>;
};

const commands = {
  checkForUpdate: () => check(),
};

export async function checkForUpdate(): Promise<Update | null> {
  const update = await invokeCommand(commands.checkForUpdate, [], "warn");
  if (!update) return null;
  const install = { installUpdate: () => update.downloadAndInstall() };
  return {
    version: update.version,
    install: () => invokeCommand(install.installUpdate, []),
  };
}
