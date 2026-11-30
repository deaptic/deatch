import { createEffect, createRoot } from "solid-js";
import { createBackoff } from "../../shared/backoff.ts";

const RETRY_MIN_MS = 30_000;
const RETRY_MAX_MS = 300_000;

export function loadWhileOn(
  isOn: () => boolean,
  isLoaded: () => boolean,
  load: () => Promise<void>,
): () => void {
  const retry = createBackoff(RETRY_MIN_MS, RETRY_MAX_MS);
  let stopped = false;

  function attempt() {
    if (stopped || !isOn()) return;
    load().then(
      () => retry.succeeded(),
      () => {
        if (!stopped) retry.schedule(attempt);
      },
    );
  }

  const dispose = createRoot((dispose) => {
    createEffect(() => {
      if (!isOn()) return retry.reset();
      if (!isLoaded()) attempt();
    });
    return dispose;
  });

  return () => {
    stopped = true;
    dispose();
    retry.reset();
  };
}
