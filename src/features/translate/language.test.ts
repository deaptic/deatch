import { expect, test } from "vite-plus/test";
import { isSameLanguage } from "./language.ts";

test("a message already in the app's language is the same language", () => {
  expect(isSameLanguage("en", "en-US")).toBe(true);
  expect(isSameLanguage("fi", "fi")).toBe(true);
  expect(isSameLanguage("es", "en-GB")).toBe(false);
});
