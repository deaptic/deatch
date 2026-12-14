import { expect, test } from "vite-plus/test";
import { errorDetail, errorMessage } from "./error.ts";

test("shows Twitch's helix message as-is, and logs its status too", () => {
  const refused = {
    kind: "helix" as const,
    message: { status: 429, message: "nope" },
  };
  expect(errorMessage(refused)).toBe("nope");
  expect(errorDetail(refused)).toBe("helix 429: nope");
});

test("translates other backend error kinds", () => {
  expect(errorMessage({ kind: "notAuthenticated" })).toBe(
    "Not signed in to Twitch",
  );
  expect(errorMessage({ kind: "http", message: "timed out" })).toBe(
    "Network error. Check your connection.",
  );
});

test("falls back for non-backend errors", () => {
  expect(errorMessage(new Error("boom"))).toBe("boom");
  expect(errorMessage("plain")).toBe("plain");
  expect(errorMessage(null)).toBe("null");
});
