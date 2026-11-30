import { expect, test } from "vite-plus/test";
import { MAX_MESSAGE } from "../../shared/feedback.ts";
import { draft, reportError } from "./store.ts";

test("an error report always fits in one feedback message", () => {
  reportError("x".repeat(10_000));
  expect(draft()?.kind).toBe("bug");
  expect(draft()!.message.length).toBeLessThan(MAX_MESSAGE);
});
