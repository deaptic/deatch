import { t } from "../../shared/i18n/index.ts";
import Text from "../../kit/Text.tsx";
import { languageName } from "../explore/index.ts";
import { isSameLanguage } from "./language.ts";
import type { MessageTranslation } from "./types.ts";

export default function TranslationLine(props: {
  translation: MessageTranslation;
}) {
  const line = () => {
    const translation = props.translation;
    switch (translation.status) {
      case "loading":
        return (
          <Text size="relative" tone="faint">
            {t("FEED_TRANSLATING_STATUS")}
          </Text>
        );
      case "failed":
        return (
          <Text size="relative" tone="negative">
            {translation.reason}
          </Text>
        );
      case "done": {
        const language = languageName(translation.from);
        if (isSameLanguage(translation.from, translation.target)) {
          return (
            <Text size="relative" tone="faint">
              {t("FEED_TRANSLATE_SAME_LABEL", { language })}
            </Text>
          );
        }
        return (
          <>
            {translation.text}
            <Text size="relative" tone="faint" class="ml-1.5 select-none">
              {t("FEED_TRANSLATED_LABEL", { language })}
            </Text>
          </>
        );
      }
    }
  };
  return <>{line()}</>;
}
