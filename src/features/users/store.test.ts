// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from "vite-plus/test";
import { getUsers } from "../../platform/twitch/users.ts";
import * as users from "./store.ts";

vi.mock("../../platform/twitch/users.ts", () => ({ getUsers: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
});

test("a failed lookup waits before asking Twitch again", async () => {
  vi.useFakeTimers();
  vi.mocked(getUsers).mockRejectedValue(new Error("rate limited"));

  const failed = expect(users.get(["123"])).rejects.toThrow("rate limited");
  await vi.advanceTimersByTimeAsync(300);
  await failed;

  await expect(users.get(["123"])).resolves.toStrictEqual([]);
  await vi.advanceTimersByTimeAsync(300);
  expect(getUsers).toHaveBeenCalledTimes(1);

  await vi.advanceTimersByTimeAsync(60_000);
  const retried = expect(users.get(["123"])).rejects.toThrow("rate limited");
  await vi.advanceTimersByTimeAsync(300);
  await retried;
  expect(getUsers).toHaveBeenCalledTimes(2);
});
