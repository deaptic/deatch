import { commands } from "../bindings.ts";
import type {
  BroadcasterParams,
  BroadcasterUserParams,
  ChannelDetails,
  ChannelInfo,
  ContentLabel,
  FollowersPage,
  GetFollowersParams,
  GetContentLabelsParams,
  GetChannelInformationParams,
  ModifyChannelInformationParams,
  StartCommercialParams,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getChannelInformation(
  params: GetChannelInformationParams,
): Promise<ChannelInfo[]> {
  return invokeCommand(commands.getChannelInformation, [params]);
}

export function getFollowedAt(
  params: BroadcasterUserParams,
): Promise<string | null> {
  return invokeCommand(commands.getFollowedAt, [params]);
}

export function getFollowers(
  params: GetFollowersParams,
): Promise<FollowersPage> {
  return invokeCommand(commands.getFollowers, [params]);
}

export async function modifyChannelInformation(
  params: ModifyChannelInformationParams,
): Promise<void> {
  await invokeCommand(commands.modifyChannelInformation, [params]);
}

export async function startCommercial(
  params: StartCommercialParams,
): Promise<void> {
  await invokeCommand(commands.startCommercial, [params]);
}

export async function addChannelModerator(
  params: BroadcasterUserParams,
): Promise<void> {
  await invokeCommand(commands.addChannelModerator, [params]);
}

export async function removeChannelModerator(
  params: BroadcasterUserParams,
): Promise<void> {
  await invokeCommand(commands.removeChannelModerator, [params]);
}

export async function addChannelVip(
  params: BroadcasterUserParams,
): Promise<void> {
  await invokeCommand(commands.addChannelVip, [params]);
}

export async function removeChannelVip(
  params: BroadcasterUserParams,
): Promise<void> {
  await invokeCommand(commands.removeChannelVip, [params]);
}

export function getChannelDetails(
  params: BroadcasterParams,
): Promise<ChannelDetails | null> {
  return invokeCommand(commands.getChannelDetails, [params]);
}

export function getContentLabels(
  params: GetContentLabelsParams,
): Promise<ContentLabel[]> {
  return invokeCommand(commands.getContentLabels, [params]);
}
