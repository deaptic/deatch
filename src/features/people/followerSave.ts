import { createEffect, createRoot, createSignal, on } from "solid-js";
import {
  clearSavedFollowers,
  finishFollowersSave,
  savedFollowers,
  saveFollowersPage,
} from "../../platform/twitch/followHistory.ts";
import type {
  FollowerChanges,
  SavedFollowersPage,
} from "../../shared/types/index.ts";
import { user } from "../users/index.ts";

export type SaveState =
  | { kind: "idle" }
  | { kind: "saving"; saved: number; total: number }
  | { kind: "failed" };

const [state, setState] = createSignal<SaveState>({ kind: "idle" });
const [savedAt, setSavedAt] = createSignal<number | null | undefined>();
const [changes, setChanges] = createSignal<FollowerChanges | null>(null);
const [version, setVersion] = createSignal(0);
let run = 0;
let current: Promise<void> = Promise.resolve();

export { state, savedAt, changes, version };

export function savesFor(broadcasterId: string): boolean {
  return broadcasterId === user()?.id;
}

export function note(page: SavedFollowersPage): void {
  setSavedAt(page.savedAt);
  setChanges(page.changes);
}

export function loadSavedAt(): void {
  savedFollowers({ filter: "following", query: "", offset: 0 })
    .then(note)
    .catch(() => {});
}

export function begin(): Promise<void> {
  if (state().kind !== "saving") current = saveAll();
  return current;
}

async function saveAll(): Promise<void> {
  const id = ++run;
  const startedAt = Date.now();
  let cursor: string | null = null;
  let saved = 0;
  setState({ kind: "saving", saved, total: 0 });
  try {
    do {
      const page = await saveFollowersPage({ startedAt, cursor });
      if (id !== run) return;
      saved += page.fetched;
      cursor = page.cursor;
      setState({ kind: "saving", saved, total: Math.max(page.total, saved) });
    } while (cursor);
    await finishFollowersSave({ startedAt });
    if (id !== run) return;
    setState({ kind: "idle" });
    setSavedAt(startedAt);
  } catch {
    if (id === run) setState({ kind: "failed" });
  } finally {
    setVersion((n) => n + 1);
  }
}

export function cancel(): void {
  run++;
  setState({ kind: "idle" });
}

export async function clear(): Promise<void> {
  cancel();
  await current;
  await clearSavedFollowers();
  setSavedAt(null);
  setChanges(null);
  setVersion((n) => n + 1);
}

export function start(): () => void {
  return createRoot((dispose) => {
    createEffect(
      on(
        () => user()?.id,
        () => {
          cancel();
          setSavedAt(undefined);
          setChanges(null);
        },
      ),
    );
    return () => {
      dispose();
      cancel();
    };
  });
}
