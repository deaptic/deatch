const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function updatesPaused(config: unknown): boolean {
  return isObject(config) && isObject(config.update)
    ? config.update.paused === true
    : false;
}
