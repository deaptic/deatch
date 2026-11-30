const DAY_MS = 24 * 60 * 60 * 1000;

export function usedForDays(
  firstUsedAt: string,
  now: number,
  days: number,
): boolean {
  const since = Date.parse(firstUsedAt);
  return !Number.isNaN(since) && now - since >= days * DAY_MS;
}

export function restOver(
  handledAt: string,
  now: number,
  days: number,
): boolean {
  return !handledAt || usedForDays(handledAt, now, days);
}
