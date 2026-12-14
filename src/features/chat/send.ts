import { sendChatMessage } from "../../platform/twitch/chat.ts";
import {
  appendLocalNotice,
  appendUnsent,
  type FeedEvent,
  markResent,
} from "../feed/index.ts";
import { errorMessage } from "../../shared/error.ts";
import type { SendChatMessageParams } from "../../shared/types/index.ts";
import { dropMessage } from "./dropReason.ts";

export type SendOutcome = "sent" | "held" | "failed";

export async function send(
  params: SendChatMessageParams,
  { quiet = false } = {},
): Promise<SendOutcome> {
  const unsent = (reason: string): SendOutcome => {
    if (!quiet) {
      appendUnsent(params.broadcasterId, reason, {
        text: params.message,
        reply: params.replyParentMessageId ?? null,
        pin: params.pin ?? false,
      });
    }
    return "failed";
  };
  try {
    const result = await sendChatMessage(params);
    if (result.isSent) return "sent";
    const reason = dropMessage(result.dropReason);
    if (result.dropReason?.code === "held") {
      appendLocalNotice(params.broadcasterId, reason);
      return "held";
    }
    if (quiet) console.warn(`message dropped: ${reason}`);
    return unsent(reason);
  } catch (error) {
    return unsent(errorMessage(error));
  }
}

export function resend(
  broadcasterId: string,
  item: FeedEvent,
): Promise<SendOutcome> {
  const unsent = item.unsent;
  if (!unsent || unsent.resent) return Promise.resolve("failed");
  markResent(broadcasterId, item.id);
  return send({
    broadcasterId,
    message: unsent.text,
    replyParentMessageId: unsent.reply,
    pin: unsent.pin,
  });
}
