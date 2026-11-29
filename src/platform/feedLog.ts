import { commands } from "./bindings.ts";
import type {
  ActivityParams,
  ActivityReport,
  AppendParams,
  AroundParams,
  FeedlogHit,
  FeedlogSearchParams,
  PageParams,
} from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export async function feedlogAppend(params: AppendParams): Promise<void> {
  await invokeCommand(commands.feedlogAppend, [params]);
}

export function feedlogPage(params: PageParams): Promise<string[]> {
  return invokeCommand(commands.feedlogPage, [params]);
}

export function feedlogActivity(
  params: ActivityParams,
): Promise<ActivityReport> {
  return invokeCommand(commands.feedlogActivity, [params]);
}

export function feedlogSearch(
  params: FeedlogSearchParams,
): Promise<FeedlogHit[]> {
  return invokeCommand(commands.feedlogSearch, [params]);
}

export function feedlogAround(params: AroundParams): Promise<string[] | null> {
  return invokeCommand(commands.feedlogAround, [params]);
}

export async function feedlogClear(): Promise<void> {
  await invokeCommand(commands.feedlogClear, []);
}
