import { commands } from "../bindings.ts";
import type {
  BroadcasterParams,
  BroadcastMeParams,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export async function bttvJoinChannel(
  params: BroadcasterParams,
): Promise<void> {
  await invokeCommand(commands.bttvJoinChannel, [params]);
}

export async function bttvLeaveChannel(
  params: BroadcasterParams,
): Promise<void> {
  await invokeCommand(commands.bttvLeaveChannel, [params]);
}

export async function bttvBroadcastMe(
  params: BroadcastMeParams,
): Promise<void> {
  await invokeCommand(commands.bttvBroadcastMe, [params]);
}
