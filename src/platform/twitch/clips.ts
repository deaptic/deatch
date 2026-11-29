import { commands } from "../bindings.ts";
import type {
  Clip,
  CreateClipParams,
  CreatedClip,
  TopClipsParams,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function createClip(params: CreateClipParams): Promise<CreatedClip> {
  return invokeCommand(commands.createClip, [params]);
}

export function getTopClips(params: TopClipsParams): Promise<Clip[]> {
  return invokeCommand(commands.getTopClips, [params]);
}
