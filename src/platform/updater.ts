import { check } from "@tauri-apps/plugin-updater";
import { invokeCommand } from "./invoke.ts";

export type Update = {
  version: string;
  install: () => Promise<void>;
};

const commands = {
  checkForUpdate: (headers: Record<string, string>) => check({ headers }),
};

export async function checkForUpdate(
  headers: Record<string, string>,
): Promise<Update | null> {
  const update = await invokeCommand(
    commands.checkForUpdate,
    [headers],
    "warn",
  );
  if (!update) return null;
  const install = { installUpdate: () => update.downloadAndInstall() };
  return {
    version: update.version,
    install: () => invokeCommand(install.installUpdate, []),
  };
}
