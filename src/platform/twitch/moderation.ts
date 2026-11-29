import { commands } from "../bindings.ts";
import type {
  AutoModSettings,
  AddBlockedTermParams,
  BannedUser,
  BannedPage,
  BanUserParams,
  BlockedTerm,
  BroadcasterParams,
  BroadcasterUserParams,
  DeleteChatMessagesParams,
  GetBannedUsersParams,
  ManageHeldAutomodMessageParams,
  RemoveBlockedTermParams,
  ResolveUnbanRequestParams,
  SetSuspiciousStatusParams,
  UnbanRequest,
  UpdateAutoModParams,
  UpdateShieldModeParams,
  UserRef,
  WarnUserParams,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getModeratedChannels(): Promise<UserRef[]> {
  return invokeCommand(commands.getModeratedChannels, []);
}

export function getAutomodSettings(
  params: BroadcasterParams,
): Promise<AutoModSettings> {
  return invokeCommand(commands.getAutomodSettings, [params]);
}

export function updateAutomodSettings(
  params: UpdateAutoModParams,
): Promise<AutoModSettings> {
  return invokeCommand(commands.updateAutomodSettings, [params]);
}

export function getShieldMode(params: BroadcasterParams): Promise<boolean> {
  return invokeCommand(commands.getShieldMode, [params]);
}

export function updateShieldMode(
  params: UpdateShieldModeParams,
): Promise<boolean> {
  return invokeCommand(commands.updateShieldMode, [params]);
}

export async function deleteChatMessages(
  params: DeleteChatMessagesParams,
): Promise<void> {
  await invokeCommand(commands.deleteChatMessages, [params]);
}

export async function banUser(params: BanUserParams): Promise<void> {
  await invokeCommand(commands.banUser, [params]);
}

export async function unbanUser(params: BroadcasterUserParams): Promise<void> {
  await invokeCommand(commands.unbanUser, [params]);
}

export function getBan(
  params: BroadcasterUserParams,
): Promise<BannedUser | null> {
  return invokeCommand(commands.getBan, [params]);
}

export async function warnUser(params: WarnUserParams): Promise<void> {
  await invokeCommand(commands.warnUser, [params]);
}

export async function manageHeldAutomodMessage(
  params: ManageHeldAutomodMessageParams,
): Promise<void> {
  await invokeCommand(commands.manageHeldAutomodMessage, [params]);
}

export function getUnbanRequests(
  params: BroadcasterParams,
): Promise<UnbanRequest[]> {
  return invokeCommand(commands.getUnbanRequests, [params]);
}

export async function resolveUnbanRequest(
  params: ResolveUnbanRequestParams,
): Promise<void> {
  await invokeCommand(commands.resolveUnbanRequest, [params]);
}

export async function setSuspiciousStatus(
  params: SetSuspiciousStatusParams,
): Promise<void> {
  await invokeCommand(commands.setSuspiciousStatus, [params]);
}

export function getBlockedTerms(
  params: BroadcasterParams,
): Promise<BlockedTerm[]> {
  return invokeCommand(commands.getBlockedTerms, [params]);
}

export function addBlockedTerm(
  params: AddBlockedTermParams,
): Promise<BlockedTerm | null> {
  return invokeCommand(commands.addBlockedTerm, [params]);
}

export async function removeBlockedTerm(
  params: RemoveBlockedTermParams,
): Promise<void> {
  await invokeCommand(commands.removeBlockedTerm, [params]);
}

export function getBannedUsers(
  params: GetBannedUsersParams,
): Promise<BannedPage> {
  return invokeCommand(commands.getBannedUsers, [params]);
}
