import { expect, test } from "vite-plus/test";
import { pageOf } from "./page.ts";

test("names the page without saying which channel", () => {
  expect(pageOf("home", "account")).toBe("home");
  expect(pageOf("changelog", "account")).toBe("whats-new");
  expect(pageOf("settings", "widgets")).toBe("settings/widgets");
  expect(pageOf({ id: "1", login: "someone" }, "account")).toBe("channel");
});
