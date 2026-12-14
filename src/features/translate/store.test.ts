import { beforeEach, expect, test, vi } from "vite-plus/test";
import { translateMessage } from "../../platform/translate.ts";
import * as translate from "./store.ts";

const settings = vi.hoisted(() => ({ on: false, language: "en-US" }));

vi.mock("../../platform/translate.ts", () => ({
  translateMessage: vi.fn(() => Promise.resolve({ from: "es", text: "Hi" })),
}));
vi.mock("../usage/index.ts", () => ({ usage: { mark: vi.fn() } }));
vi.mock("../preferences/index.ts", () => ({
  appLanguage: () => settings.language,
  systemTranslate: () => settings.on,
  setSystemTranslate: (on: boolean) => {
    settings.on = on;
  },
}));

beforeEach(() => {
  vi.mocked(translateMessage).mockClear();
});

test("nothing is sent before the user agrees, then the asked message is", async () => {
  translate.request("m1", "hola");
  expect(translateMessage).not.toHaveBeenCalled();
  expect(translate.asking()).toBe(true);

  translate.confirm();
  await vi.waitFor(() =>
    expect(translate.of("m1")).toStrictEqual({
      status: "done",
      target: "en-US",
      from: "es",
      text: "Hi",
    }),
  );
  expect(translateMessage).toHaveBeenCalledOnce();
  expect(translateMessage).toHaveBeenCalledWith({
    text: "hola",
    target: "en-US",
  });
  expect(translate.asking()).toBe(false);
});

test("a message is translated again only when asked in another language", async () => {
  settings.on = true;
  translate.request("m2", "hola");
  await vi.waitFor(() => expect(translate.of("m2")?.status).toBe("done"));
  translate.request("m2", "hola");
  expect(translateMessage).toHaveBeenCalledOnce();

  settings.language = "fi";
  expect(translate.of("m2")).toMatchObject({ target: "en-US" });
  translate.request("m2", "hola");
  await vi.waitFor(() =>
    expect(translate.of("m2")).toMatchObject({ target: "fi" }),
  );
  expect(translateMessage).toHaveBeenCalledTimes(2);
});
