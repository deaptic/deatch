import { commands } from "../bindings.ts";
import type {
  BroadcasterParams,
  CreatePredictionParams,
  EndPredictionParams,
  Prediction,
} from "../../shared/types/index.ts";
import { invokeCommand } from "../invoke.ts";

export function getActivePrediction(
  params: BroadcasterParams,
): Promise<Prediction | null> {
  return invokeCommand(commands.getActivePrediction, [params]);
}

export async function createPrediction(
  params: CreatePredictionParams,
): Promise<void> {
  await invokeCommand(commands.createPrediction, [params]);
}

export async function endPrediction(
  params: EndPredictionParams,
): Promise<void> {
  await invokeCommand(commands.endPrediction, [params]);
}
