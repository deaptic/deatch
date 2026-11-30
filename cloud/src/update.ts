import { bucketOf, UPDATE_BUCKETS } from "../../src/shared/update.ts";

export type UpdateRule = { paused: boolean; rollout: number };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function updateRule(config: unknown): UpdateRule {
  const update =
    isObject(config) && isObject(config.update) ? config.update : {};
  const rollout =
    typeof update.rollout === "number" && Number.isFinite(update.rollout)
      ? Math.min(Math.max(update.rollout, 0), UPDATE_BUCKETS)
      : UPDATE_BUCKETS;
  return { paused: update.paused === true, rollout };
}

export function offered(rule: UpdateRule, header: string | null): boolean {
  const bucket = bucketOf(header) ?? UPDATE_BUCKETS - 1;
  return !rule.paused && bucket < rule.rollout;
}
