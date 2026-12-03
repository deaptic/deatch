import { commands } from "./bindings.ts";
import type { LinkPreview } from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export function linkPreview(url: string): Promise<LinkPreview | null> {
  return invokeCommand(commands.linkPreview, [{ url }], "warn");
}
