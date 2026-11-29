import { sendChatMessage } from "../../platform/twitch/chat.ts";
import { appendLocalNotice } from "../feed/index.ts";
import type { SendChatMessageParams } from "../../shared/types/index.ts";
import { dropMessage } from "./dropReason.ts";

export type SendOutcome = "sent" | "held" | "failed";

export async function send(
  params: SendChatMessageParams,
  { quiet = false } = {},
): Promise<SendOutcome> {
  try {
    const result = await sendChatMessage(params);
    if (result.isSent) return "sent";
    const reason = dropMessage(result.dropReason);
    const held = result.dropReason?.code === "held";
    if (quiet && !held) console.warn(`message dropped: ${reason}`);
    else appendLocalNotice(params.broadcasterId, reason);
    return held ? "held" : "failed";
  } catch {
    return "failed";
  }
}
