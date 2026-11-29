import { commands } from "../bindings.ts";
import type { EmoteSetParams } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export async function seventvSubscribeEmoteSet(
  params: EmoteSetParams,
): Promise<void> {
  await invokeCommand(commands.seventvSubscribeEmoteSet, [params]);
}

export async function seventvUnsubscribeEmoteSet(
  params: EmoteSetParams,
): Promise<void> {
  await invokeCommand(commands.seventvUnsubscribeEmoteSet, [params]);
}
