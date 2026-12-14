import { expect, test, vi } from "vite-plus/test";
import { invokeCommand } from "../../platform/invoke.ts";
import {
  commandFailure,
  formatLog,
  isMissedCallback,
  isReloadNotice,
} from "./formatLog.ts";

test("joins strings and serializes objects", () => {
  expect(formatLog(["state", { kind: "raid", count: 2 }])).toBe(
    'state {"kind":"raid","count":2}',
  );
});

test("prints app errors as kind and message, not JSON", () => {
  expect(
    formatLog(["getUsers failed", { kind: "http", message: "timeout" }]),
  ).toBe("getUsers failed http: timeout");
  expect(formatLog([{ kind: "rateLimited" }])).toBe("rateLimited");
  expect(
    formatLog([{ kind: "missingScope", message: { scope: "user:read:chat" } }]),
  ).toBe("missingScope: user:read:chat");
});

test("prints errors with their stack", () => {
  expect(formatLog([new Error("boom")])).toContain("Error: boom");
});

test("keeps nested errors readable", () => {
  expect(formatLog([{ error: new TypeError("bad") }])).toBe(
    '{"error":{"name":"TypeError","message":"bad"}}',
  );
});

test("marks circular references", () => {
  const value: Record<string, unknown> = { name: "loop" };
  value.self = value;
  expect(formatLog([value])).toBe('{"name":"loop","self":"[Circular]"}');
});

test("prints a shared object each time it appears", () => {
  const shared = { id: 1 };
  expect(formatLog([{ a: shared, b: shared }])).toBe(
    '{"a":{"id":1},"b":{"id":1}}',
  );
});

test("prints bigints", () => {
  expect(formatLog([{ total: 12n }])).toBe('{"total":"12n"}');
});

test("names values that cannot be serialized", () => {
  class Broken {
    toJSON(): never {
      throw new Error("no");
    }
  }
  expect(formatLog([new Broken()])).toBe("[unserializable Broken]");
});

test("prints undefined", () => {
  expect(formatLog(["value", undefined])).toBe("value undefined");
});

test("recognises Tauri's warnings after a dev reload", () => {
  expect(
    isReloadNotice([
      "IPC custom protocol failed, Tauri will now use the postMessage interface instead",
      new TypeError("Failed to fetch"),
    ]),
  ).toBe(true);
  expect(isReloadNotice(["storage: x not written"])).toBe(false);
  expect(isReloadNotice([{ kind: "http" }])).toBe(false);
});

test("recognises a callback that died with an old page", () => {
  expect(
    isMissedCallback([
      "[TAURI] Couldn't find callback id 2459736047. This might happen when the app is reloaded while Rust is running an asynchronous operation.",
    ]),
  ).toBe(true);
  expect(isMissedCallback(["IPC custom protocol failed"])).toBe(false);
});

test("reads which command failed, how, and Twitch's status", () => {
  expect(
    commandFailure([
      "[cmd] ffzGetGlobalEmotes failed: unreachable: error sending request (5012 ms)",
    ]),
  ).toEqual({
    command: "ffzGetGlobalEmotes",
    kind: "unreachable",
    status: null,
  });
  expect(
    commandFailure([
      "[cmd] sendShoutout failed: helix 429: The broadcaster may not give another Shoutout (40 ms)",
    ]),
  ).toEqual({ command: "sendShoutout", kind: "helix", status: "429" });
  expect(commandFailure(["something else"])).toBeNull();
  expect(commandFailure([{ kind: "unreachable" }])).toBeNull();
});

test("reads the failure from the warning a failed command logs", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  async function sendThing(): Promise<never> {
    throw { kind: "helix", message: { status: 400, message: "bad body" } };
  }
  await expect(invokeCommand(sendThing, [])).rejects.toBeTruthy();
  expect(commandFailure(warn.mock.calls[0] ?? [])).toEqual({
    command: "sendThing",
    kind: "helix",
    status: "400",
  });
  warn.mockRestore();
});
