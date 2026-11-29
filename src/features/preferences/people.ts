import { produce } from "solid-js/store";
import { prefs, setPrefs } from "./core.ts";
import { clip, MAX_NICKNAME_LENGTH, MAX_NOTE_LENGTH } from "./schema/index.ts";

type PersonalMap = "nicknames" | "notes";

const LIMITS: Record<PersonalMap, number> = {
  nicknames: MAX_NICKNAME_LENGTH,
  notes: MAX_NOTE_LENGTH,
};

function write(map: PersonalMap, userId: string, value: string) {
  const kept = clip(value, LIMITS[map]);
  setPrefs(
    map,
    produce((entries) => {
      if (kept) entries[userId] = kept;
      else delete entries[userId];
    }),
  );
}

export const nickname = (userId: string): string | undefined =>
  prefs.nicknames[userId];

export const note = (userId: string): string | undefined => prefs.notes[userId];

export const nicknamedUserIds = (): string[] => Object.keys(prefs.nicknames);

export const notedUserIds = (): string[] => Object.keys(prefs.notes);

export const setNickname = (userId: string, value: string) =>
  write("nicknames", userId, value);

export const setNote = (userId: string, value: string) =>
  write("notes", userId, value);
