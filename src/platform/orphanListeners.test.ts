import { expect, test } from "vite-plus/test";
import { orphanListeners } from "./orphanListeners.ts";

test("listeners whose callback died with an old page are found", () => {
  const table = Object.create(null) as Record<
    string,
    Record<string, { handlerId: number }>
  >;
  Object.defineProperty(table, "chat-message", {
    value: Object.create(null),
  });
  Object.defineProperty(table["chat-message"], "7", {
    value: { handlerId: 100 },
  });
  Object.defineProperty(table["chat-message"], "8", {
    value: { handlerId: 200 },
  });
  const alive = new Set([200]);
  expect(orphanListeners(table, (id) => alive.has(id))).toStrictEqual([
    { event: "chat-message", eventId: 7 },
  ]);
});
