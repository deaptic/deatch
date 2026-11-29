import { commands } from "../bindings.ts";
import type {
  BadgeSet,
  BroadcasterPairParams,
  BroadcasterParams,
  ChatSettings,
  Emote,
  GetRecentMessagesParams,
  GetUserChatColorParams,
  PinMessageParams,
  PinnedMessage,
  RecentHistory,
  SendChatAnnouncementParams,
  SendChatMessageParams,
  SendMessageResult,
  UnpinMessageParams,
  UpdateChatSettingsParams,
  UpdateUserChatColorParams,
  UserEmote,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getGlobalEmotes(): Promise<Emote[]> {
  return invokeCommand(commands.getGlobalEmotes, []);
}

export function getUserEmotes(): Promise<UserEmote[]> {
  return invokeCommand(commands.getUserEmotes, []);
}

export function getFollowerEmotes(
  params: BroadcasterParams,
): Promise<UserEmote[]> {
  return invokeCommand(commands.getFollowerEmotes, [params]);
}

export function getGlobalChatBadges(): Promise<BadgeSet[]> {
  return invokeCommand(commands.getGlobalChatBadges, []);
}

export function getChannelChatBadges(
  params: BroadcasterParams,
): Promise<BadgeSet[]> {
  return invokeCommand(commands.getChannelChatBadges, [params]);
}

export async function sendShoutout(
  params: BroadcasterPairParams,
): Promise<void> {
  await invokeCommand(commands.sendShoutout, [params]);
}

export function sendChatMessage(
  params: SendChatMessageParams,
): Promise<SendMessageResult> {
  return invokeCommand(commands.sendChatMessage, [params]);
}

export function getRecentMessages(
  params: GetRecentMessagesParams,
): Promise<RecentHistory> {
  return invokeCommand(commands.getRecentMessages, [params]);
}

export async function sendChatAnnouncement(
  params: SendChatAnnouncementParams,
): Promise<void> {
  await invokeCommand(commands.sendChatAnnouncement, [params]);
}

export function getChatSettings(
  params: BroadcasterParams,
): Promise<ChatSettings> {
  return invokeCommand(commands.getChatSettings, [params]);
}

export async function updateChatSettings(
  params: UpdateChatSettingsParams,
): Promise<void> {
  await invokeCommand(commands.updateChatSettings, [params]);
}

export function getUserChatColor(
  params: GetUserChatColorParams,
): Promise<string | null> {
  return invokeCommand(commands.getUserChatColor, [params]);
}

export async function updateUserChatColor(
  params: UpdateUserChatColorParams,
): Promise<void> {
  await invokeCommand(commands.updateUserChatColor, [params]);
}

export function getPinnedMessage(
  params: BroadcasterParams,
): Promise<PinnedMessage | null> {
  return invokeCommand(commands.getPinnedMessage, [params]);
}

export async function pinMessage(params: PinMessageParams): Promise<void> {
  await invokeCommand(commands.pinMessage, [params]);
}

export async function unpinMessage(params: UnpinMessageParams): Promise<void> {
  await invokeCommand(commands.unpinMessage, [params]);
}
