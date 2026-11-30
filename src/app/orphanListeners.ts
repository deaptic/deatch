import { removeOrphanListeners } from "../platform/orphanListeners.ts";

const SWEEP_DELAY_MS = 100;
const SWEEP_EVERY_MS = 10 * 60 * 1000;

let pending: ReturnType<typeof setTimeout> | undefined;

export function sweepSoon(): void {
  if (pending) return;
  pending = setTimeout(() => {
    pending = undefined;
    void removeOrphanListeners().catch(() => {});
  }, SWEEP_DELAY_MS);
}

export function start(): () => void {
  sweepSoon();
  const timer = setInterval(sweepSoon, SWEEP_EVERY_MS);
  return () => {
    clearInterval(timer);
    clearTimeout(pending);
    pending = undefined;
  };
}
