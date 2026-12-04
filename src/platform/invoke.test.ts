import { expect, test, vi } from "vite-plus/test";
import { invokeCommand } from "./invoke.ts";

const failing = (error: unknown) =>
  async function fetchThing(): Promise<never> {
    throw error;
  };

test("an unreachable server is a warning, broken data is an error", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});

  await expect(
    invokeCommand(failing({ kind: "unreachable", message: "timed out" }), []),
  ).rejects.toBeTruthy();
  expect(warn).toHaveBeenCalledOnce();
  expect(error).not.toHaveBeenCalled();

  await expect(
    invokeCommand(failing({ kind: "invalid", message: "bad json" }), []),
  ).rejects.toBeTruthy();
  expect(error).toHaveBeenCalledOnce();

  warn.mockRestore();
  error.mockRestore();
});
