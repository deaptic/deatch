import { commands } from "../bindings.ts";
import type { SevenTvTopicParams } from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export async function seventvJoin(params: SevenTvTopicParams): Promise<void> {
  await invokeCommand(commands.seventvJoin, [params]);
}

export async function seventvLeave(params: SevenTvTopicParams): Promise<void> {
  await invokeCommand(commands.seventvLeave, [params]);
}
