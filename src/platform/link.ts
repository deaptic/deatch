import { commands } from "./bindings.ts";
import type {
  LinkChannelParams,
  RedeemParams,
  ClaimDropsParams,
  SetCompressorParams,
  SetGainParams,
  SetMutedParams,
} from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export async function linkSetMuted(params: SetMutedParams): Promise<void> {
  await invokeCommand(commands.linkSetMuted, [params]);
}

export async function linkSetGain(params: SetGainParams): Promise<void> {
  await invokeCommand(commands.linkSetGain, [params]);
}

export async function linkRequestState(): Promise<void> {
  await invokeCommand(commands.linkRequestState, []);
}

export async function linkFocus(params: LinkChannelParams): Promise<void> {
  await invokeCommand(commands.linkFocus, [params]);
}

export async function linkClaimBonus(params: LinkChannelParams): Promise<void> {
  await invokeCommand(commands.linkClaimBonus, [params]);
}

export async function linkRedeem(params: RedeemParams): Promise<void> {
  await invokeCommand(commands.linkRedeem, [params]);
}

export async function linkSetCompressor(
  params: SetCompressorParams,
): Promise<void> {
  await invokeCommand(commands.linkSetCompressor, [params]);
}

export async function linkClaimDrops(params: ClaimDropsParams): Promise<void> {
  await invokeCommand(commands.linkClaimDrops, [params]);
}

export async function linkClose(params: LinkChannelParams): Promise<void> {
  await invokeCommand(commands.linkClose, [params]);
}
