import { commands } from "../bindings.ts";
import type {
  MarkWhispersReadParams,
  SaveWhispersParams,
  SendWhisperParams,
  Whisper,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export async function sendWhisper(params: SendWhisperParams): Promise<void> {
  await invokeCommand(commands.sendWhisper, [params]);
}

export function listWhispers(): Promise<Whisper[]> {
  return invokeCommand(commands.whispersList, []);
}

export async function saveWhispers(params: SaveWhispersParams): Promise<void> {
  await invokeCommand(commands.whispersSave, [params]);
}

export async function markWhispersRead(
  params: MarkWhispersReadParams,
): Promise<void> {
  await invokeCommand(commands.whispersMarkRead, [params]);
}
