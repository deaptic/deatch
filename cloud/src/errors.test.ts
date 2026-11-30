import { expect, test } from "vite-plus/test";
import { newPost, parseReport, repeatLine } from "./errors.ts";

const valid = {
  fingerprint: "0123456789abcdef",
  source: "deatch::emotes",
  message: "7tv frame unreadable",
  appVersion: "0.6.0",
  os: "Windows 11 Pro",
};

test("keeps a valid report and refuses odd ones", () => {
  expect(parseReport(valid)).toStrictEqual(valid);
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
