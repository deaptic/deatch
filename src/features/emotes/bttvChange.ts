import { t } from "../../shared/i18n/index.ts";
import type { BttvChange, EmoteEntry } from "../../shared/types/index.ts";

export function apply(emotes: EmoteEntry[], change: BttvChange): EmoteEntry[] {
  switch (change.kind) {
    case "added":
      return [
        ...emotes.filter((e) => e.url !== change.emote.url),
        change.emote,
      ];
    case "renamed":
      return emotes.map((e) =>
        e.url === change.url ? { ...e, name: change.name } : e,
      );
    case "removed":
      return emotes.filter((e) => e.url !== change.url);
  }
}

export function describe(
  emotes: EmoteEntry[],
  change: BttvChange,
): string | null {
  if (change.kind === "added") {
    return t("FEED_EMOTE_ADDED_LINE", { emote: change.emote.name });
  }
  const before = emotes.find((e) => e.url === change.url)?.name;
  if (!before) return null;
  return change.kind === "removed"
    ? t("FEED_EMOTE_REMOVED_LINE", { emote: before })
    : t("FEED_EMOTE_RENAMED_LINE", { from: before, to: change.name });
}
