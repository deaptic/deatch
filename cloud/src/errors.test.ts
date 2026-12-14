import { expect, test } from "vite-plus/test";
import { newPost, ErrorReportSchema, repeatLine } from "./errors.ts";

const parseReport = (body: unknown) =>
  ErrorReportSchema.safeParse(body).data ?? null;
const valid = {
  fingerprint: "0123456789abcdef",
  source: "deatch::emotes",
  message: "7tv frame unreadable",
  appVersion: "0.6.0",
  os: "Windows 11 Pro",
};

test("keeps a valid report and refuses odd ones", () => {
  expect(parseReport(valid)).toStrictEqual({
    ...valid,
    location: null,
    page: null,
  });
  expect(parseReport({ ...valid, fingerprint: "nothex!!nothex!!" })).toBeNull();
  expect(parseReport({ ...valid, message: "a".repeat(301) })).toBeNull();
  expect(parseReport({ ...valid, source: " " })).toBeNull();
  expect(parseReport(null)).toBeNull();
});

test("a new error opens a tagged post that never pings", () => {
  const post = newPost(parseReport(valid)!, "999");
  expect(post.thread_name).toBe("7tv frame unreadable");
  expect(post.applied_tags).toStrictEqual(["999"]);
  expect(post.allowed_mentions).toStrictEqual({ parse: [] });
  expect(post.content).toContain("- Where: deatch::emotes");
  expect(repeatLine(parseReport(valid)!).content).toBe(
    "Again: Deatch 0.6.0 · Windows 11 Pro",
  );
});

test("the code location and page show when they look right", () => {
  const placed = parseReport({
    ...valid,
    location: "src/emotes/bttv_events.rs:142",
    page: "settings/widgets",
  })!;
  const post = newPost(placed);
  expect(post.content).toContain("- Code: src/emotes/bttv_events.rs:142");
  expect(post.content).toContain("- Page: settings/widgets");
  const odd = parseReport({
    ...valid,
    location: String.raw`C:\Users\viewer1\x.rs:1`,
    page: "[x](https://evil)",
  })!;
  expect(odd.location).toBeNull();
  expect(odd.page).toBeNull();
  expect(newPost(odd).content).not.toContain("Code:");
});
