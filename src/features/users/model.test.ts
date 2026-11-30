import { expect, test } from "vite-plus/test";
import type { User } from "../../shared/types/index.ts";
import {
  changedEntries,
  freshEntries,
  isKnownUser,
  isNewAccount,
  mergeUser,
  sameUser,
} from "./model.ts";
import { isUserId } from "../../shared/user.ts";

const full: User = {
  id: "1",
  login: "viewer1",
  displayName: "Viewer1",
  profileImageUrl: "https://cdn/viewer1-300x300.png",
  offlineImageUrl: null,
  description: "hi",
  broadcasterType: "affiliate",
  createdAt: "2020-01-01T00:00:00Z",
};

test("mergeUser lets a partial user only rename and fill gaps", () => {
  const partial: User = {
    ...full,
    displayName: "VIEWER1",
    profileImageUrl: "",
    description: "",
    broadcasterType: "normal",
    createdAt: "",
  };
  expect(mergeUser(full, partial, false)).toStrictEqual({
    ...full,
    displayName: "VIEWER1",
  });
  expect(
    mergeUser(
      { ...partial, profileImageUrl: "" },
      {
        ...partial,
        profileImageUrl: "https://cdn/new.png",
      },
      false,
    ).profileImageUrl,
  ).toBe("https://cdn/new.png");
});

test("mergeUser takes a whole user from Twitch as is", () => {
  const renamed = { ...full, login: "viewer2", description: "" };
  expect(mergeUser(full, renamed, true)).toStrictEqual(renamed);
});

test("sameUser compares every field", () => {
  expect(sameUser(full, { ...full })).toBe(true);
  expect(sameUser(full, { ...full, description: "" })).toBe(false);
});

test("sameUser sees fields the cached user never had", () => {
  const { offlineImageUrl: _, ...older } = full;
  expect(sameUser(older as User, { ...full, offlineImageUrl: "x" })).toBe(
    false,
  );
});

test("isUserId accepts Twitch numeric ids only", () => {
  expect(isUserId("1001")).toBe(true);
  expect(isUserId("viewer1")).toBe(false);
  expect(isUserId("")).toBe(false);
});

test("isKnownUser rejects malformed stored entries", () => {
  expect(isKnownUser({ user: full, fetchedAt: 1 })).toBe(true);
  expect(isKnownUser({ user: full, fetchedAt: null })).toBe(true);
  expect(isKnownUser(null)).toBe(false);
  expect(isKnownUser({ user: null, fetchedAt: 1 })).toBe(false);
  expect(isKnownUser({ user: full })).toBe(false);
  expect(isKnownUser({ user: full, at: 1 })).toBe(false);
});

test("freshEntries drops expired entries and keeps the newest up to max", () => {
  const at = (n: number | null) => ({ user: full, fetchedAt: n });
  const entries = {
    old: at(0),
    partial: at(null),
    a: at(900),
    b: at(950),
    c: at(990),
  };
  expect(Object.keys(freshEntries(entries, 1000, 500, 2))).toStrictEqual([
    "c",
    "b",
  ]);
});

test("freshEntries never drops kept ids", () => {
  const at = (n: number | null) => ({ user: full, fetchedAt: n });
  const entries = { me: at(null), a: at(900), b: at(950), c: at(990) };
  expect(
    Object.keys(freshEntries(entries, 1000, 500, 2, new Set(["me"]))),
  ).toStrictEqual(["me", "c"]);
});

test("changedEntries skips unchanged users and builds on earlier duplicates", () => {
  const table = { "1": { user: full, fetchedAt: 5 } };
  expect(changedEntries(table, [{ ...full }], null).size).toBe(0);

  const renamed = { ...full, displayName: "VIEWER1" };
  const changed = changedEntries(table, [renamed, { ...renamed }], null);
  expect(changed.get("1")).toStrictEqual({ user: renamed, fetchedAt: 5 });
});

test("changedEntries keeps the cached object when only fetchedAt moves", () => {
  const table = { "1": { user: full, fetchedAt: 5 } };
  const entry = changedEntries(table, [{ ...full }], 9).get("1");
  expect(entry?.fetchedAt).toBe(9);
  expect(entry?.user).toBe(full);
});

test("isNewAccount counts accounts younger than the age, never unknown ones", () => {
  const week = 7 * 24 * 60 * 60 * 1000;
  const now = Date.parse("2026-11-30T12:00:00Z");
  expect(isNewAccount("2026-11-28T12:00:00Z", now, week)).toBe(true);
  expect(isNewAccount("2026-11-23T12:00:00Z", now, week)).toBe(false);
  expect(isNewAccount("", now, week)).toBe(false);
});
