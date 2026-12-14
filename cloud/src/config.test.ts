import { expect, test } from "vite-plus/test";
import { describeConfig, ConfigSchema } from "./config.ts";

const parseConfig = (body: unknown) =>
  ConfigSchema.safeParse(body).data ?? null;
const valid = {
  off: ["sevenTv", "sevenTv"],
  notice: { id: "n1", en: " 7TV is down " },
  update: { paused: false },
};

test("a valid config is cleaned and kept", () => {
  expect(parseConfig(valid)).toStrictEqual({
    off: ["sevenTv"],
    notice: { id: "n1", en: "7TV is down" },
    update: { paused: false },
  });
  expect(parseConfig({ ...valid, notice: null })?.notice).toBe(null);
});

test("anything odd is refused instead of saved", () => {
  expect(parseConfig({ ...valid, off: ["sevenTv", "unknown"] })).toBe(null);
  expect(parseConfig({ ...valid, update: { paused: "no" } })).toBe(null);
  expect(
    parseConfig({
      ...valid,
      notice: { id: "n1", en: "x".repeat(301) },
    }),
  ).toBe(null);
  expect(parseConfig({ ...valid, notice: { id: "", en: "a" } })).toBe(null);
  expect(parseConfig({ off: [] })).toBe(null);
});

test("a change is described in a few readable lines", () => {
  const config = parseConfig(valid)!;
  expect(describeConfig(config)).toBe(
    [
      "Remote settings changed",
      "Updates: on",
      "Switched off: sevenTv",
      "Notice: 7TV is down",
    ].join("\n"),
  );
});
