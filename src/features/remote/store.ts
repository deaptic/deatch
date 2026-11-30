import { createSignal } from "solid-js";
import { remoteGetConfig, remoteSaveConfig } from "../../platform/remote.ts";
import type {
  RemoteConfig,
  RemoteNotice,
  RemoteSwitch,
} from "../../shared/types/index.ts";
import * as storage from "../../platform/storage.ts";
import { STORAGE_KEYS } from "../../platform/storageKeys.ts";

const REFRESH_MS = 6 * 60 * 60 * 1000;

const [config, setConfig] = createSignal<RemoteConfig>({
  off: [],
  notice: null,
  update: { paused: false },
});

export { config };

export async function save(next: RemoteConfig): Promise<void> {
  await remoteSaveConfig(next);
  setConfig(next);
}
const [dismissed, setDismissed] = createSignal<string | null>(null);
const [loaded, setLoaded] = createSignal(false);
const [received, setReceived] = createSignal(false);

export { loaded, received };

export const remoteOff = (name: RemoteSwitch): boolean =>
  config().off.includes(name);

export function notice(): RemoteNotice | null {
  const current = config().notice;
  return current && current.id !== dismissed() ? current : null;
}

export function dismissNotice(): void {
  const current = config().notice;
  if (!current) return;
  storage.writeText(STORAGE_KEYS.noticeDismissed, current.id);
  setDismissed(current.id);
}

export function refresh(): void {
  remoteGetConfig()
    .then(
      (fresh) => {
        setConfig(fresh);
        setReceived(true);
      },
      () => {},
    )
    .finally(() => setLoaded(true));
}

export function start(): () => void {
  setDismissed(storage.readText(STORAGE_KEYS.noticeDismissed));
  refresh();
  const timer = setInterval(refresh, REFRESH_MS);
  return () => clearInterval(timer);
}
