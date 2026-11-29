import { commands } from "../bindings.ts";
import type {
  BroadcasterParams,
  CharityCampaign,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getCharityCampaign(
  params: BroadcasterParams,
): Promise<CharityCampaign | null> {
  return invokeCommand(commands.getCharityCampaign, [params]);
}
