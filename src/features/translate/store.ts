import { createSignal } from "solid-js";
import { createStore, reconcile } from "solid-js/store";
import { translateMessage } from "../../platform/translate.ts";
import { errorMessage, isAppError } from "../../shared/error.ts";
import { t } from "../../shared/i18n/index.ts";
import {
  appLanguage,
  setSystemTranslate,
  systemTranslate,
} from "../preferences/index.ts";
import { usage } from "../usage/index.ts";
import type { MessageTranslation } from "./types.ts";

type Request = { messageId: string; text: string };

const [translations, setTranslations] = createStore<
  Record<string, MessageTranslation>
>({});
const [pending, setPending] = createSignal<Request | null>(null);

export const of = (messageId: string): MessageTranslation | undefined =>
  translations[messageId];

export const asking = () => pending() !== null;

function failure(e: unknown): string {
  return isAppError(e) && e.kind === "rateLimited"
    ? t("FEED_TRANSLATE_LIMIT_ERROR")
    : errorMessage(e);
}

function isCurrent(known: MessageTranslation | undefined, target: string) {
  if (!known || known.status === "failed") return false;
  return known.status === "loading" || known.target === target;
}

function show(messageId: string, translation: MessageTranslation) {
  setTranslations(messageId, reconcile(translation));
}

async function run({ messageId, text }: Request) {
  const target = appLanguage();
  if (isCurrent(translations[messageId], target)) return;
  show(messageId, { status: "loading" });
  try {
    const done = await translateMessage({ text, target });
    show(messageId, { status: "done", target, ...done });
    usage.mark("chat.translated");
  } catch (e) {
    show(messageId, { status: "failed", reason: failure(e) });
  }
}

export function request(messageId: string, text: string) {
  if (systemTranslate()) void run({ messageId, text });
  else setPending({ messageId, text });
}

export function confirm() {
  const asked = pending();
  setPending(null);
  if (!asked) return;
  setSystemTranslate(true);
  void run(asked);
}

export function cancel() {
  setPending(null);
}
