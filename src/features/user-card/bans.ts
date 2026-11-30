import { banUser, unbanUser } from "../../platform/twitch/moderation.ts";
import { type BanChoice, secondsFor } from "./banDurations.ts";
import type { BroadcasterUserParams } from "../../shared/types/index.ts";
import { usage } from "../usage/index.ts";

export function apply(
  target: BroadcasterUserParams,
  choice: BanChoice,
  reason?: string,
): Promise<void> {
  const action =
    choice === "unban"
      ? unbanUser(target)
      : banUser({ ...target, duration: secondsFor(choice), reason });
  return action.then(() => usage.mark("moderation.actions"));
}
