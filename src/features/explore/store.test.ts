// @vitest-environment happy-dom
import { expect, test } from "vite-plus/test";
import type { Category } from "../../shared/types/index.ts";
import { selectedCategory, setCategory, toggleCategory } from "./store.ts";

const chess = (): Category => ({ id: "1", name: "Chess", boxArtUrl: "a" });
const art = (): Category => ({ id: "2", name: "Art", boxArtUrl: "b" });

test("switching categories replaces the pick and leaves the list alone", () => {
  const first = chess();
  const second = art();
  toggleCategory(first);
  const picked = selectedCategory();
  toggleCategory(second);
  expect(selectedCategory()?.name).toBe("Art");
  expect(selectedCategory()).not.toBe(picked);
  expect(first).toStrictEqual(chess());
  toggleCategory(second);
  expect(selectedCategory()).toBeNull();
  setCategory(null);
});
