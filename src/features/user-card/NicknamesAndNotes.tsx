import { t } from "../../shared/i18n/index.ts";
import {
  MAX_NICKNAME_LENGTH,
  MAX_NOTE_LENGTH,
  nickname,
  nicknamedUserIds,
  note,
  notedUserIds,
  setNickname,
  setNote,
} from "../preferences/index.ts";
import PeopleCard from "./PeopleCard.tsx";

export default function NicknamesAndNotes() {
  return (
    <>
      <PeopleCard
        title={t("SETTINGS_ACCOUNT_NICKNAMES_TITLE")}
        empty={t("SETTINGS_ACCOUNT_NICKNAMES_EMPTY")}
        ids={nicknamedUserIds}
        value={nickname}
        save={setNickname}
        maxLength={MAX_NICKNAME_LENGTH}
      />
      <PeopleCard
        title={t("SETTINGS_ACCOUNT_NOTES_TITLE")}
        empty={t("SETTINGS_ACCOUNT_NOTES_EMPTY")}
        ids={notedUserIds}
        value={note}
        save={setNote}
        maxLength={MAX_NOTE_LENGTH}
        multiline
      />
    </>
  );
}
