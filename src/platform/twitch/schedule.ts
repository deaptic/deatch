import { commands } from "../bindings.ts";
import type {
  GetSchedulesParams,
  ScheduledStream,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getSchedules(
  params: GetSchedulesParams,
): Promise<ScheduledStream[]> {
  return invokeCommand(commands.getSchedules, [params]);
}
