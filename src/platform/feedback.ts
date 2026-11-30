import { commands } from "./bindings.ts";
import type { SendFeedbackParams } from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export function sendFeedback(params: SendFeedbackParams): Promise<null> {
  return invokeCommand(commands.sendFeedback, [params]);
}
