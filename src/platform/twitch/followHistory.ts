import { commands } from "../bindings.ts";
import type {
  FetchedPage,
  FetchFollowersPageParams,
  FinishFollowersSaveParams,
  SavedFollowersPage,
  SavedFollowersParams,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function saveFollowersPage(
  params: FetchFollowersPageParams,
): Promise<FetchedPage> {
  return invokeCommand(commands.followersSavePage, [params]);
}

export async function finishFollowersSave(
  params: FinishFollowersSaveParams,
): Promise<void> {
  await invokeCommand(commands.followersSaveFinish, [params]);
}

export function savedFollowers(
  params: SavedFollowersParams,
): Promise<SavedFollowersPage> {
  return invokeCommand(commands.followersSaved, [params]);
}

export async function clearSavedFollowers(): Promise<void> {
  await invokeCommand(commands.followersClear, []);
}
