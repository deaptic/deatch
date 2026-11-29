import { commands } from "../bindings.ts";
import type {
  CreateStreamMarkerParams,
  GetStreamsFromIdsParams,
  GetStreamsParams,
  PaginatedResponse,
  Stream,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getStreams(
  params: GetStreamsParams = {},
): Promise<PaginatedResponse<Stream>> {
  return invokeCommand(commands.getStreams, [params]);
}

export function getStreamsFromIds(
  params: GetStreamsFromIdsParams,
): Promise<Stream[]> {
  return invokeCommand(commands.getStreamsFromIds, [params]);
}

export function getFollowedStreams(): Promise<Stream[]> {
  return invokeCommand(commands.getFollowedStreams, []);
}

export async function createStreamMarker(
  params: CreateStreamMarkerParams = {},
): Promise<void> {
  await invokeCommand(commands.createStreamMarker, [params]);
}
