import * as opener from "@tauri-apps/plugin-opener";
import { invokeCommand } from "./invoke.ts";

const commands = {
  openUrl: (url: string) => opener.openUrl(url),
};

export function openUrl(url: string): Promise<void> {
  return invokeCommand(commands.openUrl, [url]);
}
