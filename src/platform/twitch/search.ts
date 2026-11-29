import { commands } from "../bindings.ts";
import type {
  Category,
  SearchChannel,
  SearchParams,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function searchChannels(params: SearchParams): Promise<SearchChannel[]> {
  return invokeCommand(commands.searchChannels, [params]);
}

export function searchCategories(params: SearchParams): Promise<Category[]> {
  return invokeCommand(commands.searchCategories, [params]);
}

export function getTopCategories(first: number): Promise<Category[]> {
  return invokeCommand(commands.getTopCategories, [first]);
}
