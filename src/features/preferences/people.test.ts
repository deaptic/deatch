import { expect, test } from "vite-plus/test";
import { prefs } from "./core.ts";
import { nickname, note, setNickname, setNote } from "./people.ts";

test("saved text is trimmed, and clearing it removes the entry", () => {
  setNickname("42", " Steve ");
  setNote("42", "Ban evader");
  expect(nickname("42")).toBe("Steve");

  setNickname("42", "  ");
  expect(nickname("42")).toBeUndefined();
  expect("42" in prefs.nicknames).toBe(false);
  expect(note("42")).toBe("Ban evader");
});
