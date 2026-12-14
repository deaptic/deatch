import { commands } from "./bindings.ts";
import type { TranslateParams, Translation } from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export function translateMessage(
  params: TranslateParams,
): Promise<Translation> {
  return invokeCommand(commands.translateMessage, [params]);
}
