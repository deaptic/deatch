import { invoke } from "@tauri-apps/api/core";
import { invokeCommand } from "./invoke.ts";

const LISTENERS_KEY = "__internal_unstable_listeners_object_id__";

type ListenerTable = Record<string, Record<string, { handlerId: number }>>;

export type OrphanListener = { event: string; eventId: number };

export function orphanListeners(
  table: ListenerTable,
  isAlive: (handlerId: number) => boolean,
): OrphanListener[] {
  return Object.getOwnPropertyNames(table).flatMap((event) => {
    const listeners = table[event] ?? {};
    return Object.getOwnPropertyNames(listeners)
      .filter((id) => !isAlive(listeners[id]?.handlerId ?? -1))
      .map((id) => ({ event, eventId: Number(id) }));
  });
}

const commands = {
  removeOrphanListeners: async (): Promise<number> => {
    const page = globalThis as unknown as Record<string, unknown> & {
      __TAURI_INTERNALS__?: { callbacks?: Map<number, unknown> };
    };
    const table = page[LISTENERS_KEY] as ListenerTable | undefined;
    const callbacks = page.__TAURI_INTERNALS__?.callbacks;
    if (!table || !callbacks) return 0;
    const orphans = orphanListeners(table, (id) => callbacks.has(id));
    await Promise.all(
      orphans.map(async (orphan) => {
        await invoke("plugin:event|unlisten", orphan);
        const listeners = table[orphan.event];
        if (listeners) delete listeners[String(orphan.eventId)];
      }),
    );
    return orphans.length;
  },
};

export function removeOrphanListeners(): Promise<number> {
  return invokeCommand(commands.removeOrphanListeners, []);
}
