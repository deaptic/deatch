import { expect, test } from "vite-plus/test";
import { listPage } from "./listPage.ts";

const names = ["anna", "bert", "carl", "dana", "eve", "finn", "gus"];
const self = (name: string) => name;

test("pages hold a fixed number of rows and report their range", () => {
  const second = listPage(names, self, "", 1, 3);
  expect(second.items).toEqual(["dana", "eve", "finn"]);
  expect(second).toMatchObject({ page: 1, pages: 3, from: 4, to: 6, total: 7 });
});

test("search narrows the list and a page past the end falls back to the last", () => {
  const found = listPage(names, self, "AN", 5, 3);
  expect(found.items).toEqual(["anna", "dana"]);
  expect(found).toMatchObject({ page: 0, pages: 1, total: 2 });
});

test("no match gives an empty first page", () => {
  expect(listPage(names, self, "zzz", 0, 3)).toMatchObject({
    items: [],
    pages: 1,
    from: 0,
    to: 0,
    total: 0,
  });
});
