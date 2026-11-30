import { KINDS, MAX_MESSAGE } from "../../src/shared/feedback.ts";

export type Kind = (typeof KINDS)[number];

const MAX_TITLE = 100;

export type Tags = Partial<Record<Kind, string>>;

export type Sender = { id: string; login: string };

export type Feedback = {
  kind: Kind;
  message: string;
  appVersion: string;
  os: string;
  language: string;
  page: string | null;
  sender: Sender | null;
};

const TWITCH_ID = /^\d{1,20}$/;
const TWITCH_LOGIN = /^[a-z0-9_]{1,25}$/i;
const PAGE = /^[a-z0-9/-]{1,40}$/;

const TITLES: Record<Kind, string> = {
  bug: "Bug",
  feature: "Feature",
  other: "Other",
};

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

function sender(value: unknown): Sender | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object") return undefined;
  const { id, login } = value as Record<string, unknown>;
  return typeof id === "string" &&
    typeof login === "string" &&
    TWITCH_ID.test(id) &&
    TWITCH_LOGIN.test(login)
    ? { id, login }
    : undefined;
}

export function parseFeedback(body: unknown): Feedback | null {
  if (typeof body !== "object" || body === null) return null;
  const raw = body as Record<string, unknown>;
  const kind = KINDS.find((k) => k === raw.kind);
  const message = text(raw.message, MAX_MESSAGE);
  const appVersion = text(raw.appVersion, 32);
  const os = text(raw.os, 100);
  const language = text(raw.language, 16);
  const from = sender(raw.sender);
  const page =
    typeof raw.page === "string" && PAGE.test(raw.page) ? raw.page : null;
  if (!kind || !message || !appVersion || !os || !language) return null;
  if (from === undefined) return null;
  return { kind, message, appVersion, os, language, page, sender: from };
}

function postTitle(feedback: Feedback, tagged: boolean): string {
  const text = feedback.message.replace(/\s+/g, " ");
  const title = tagged ? text : `${TITLES[feedback.kind]}: ${text}`;
  return title.length > MAX_TITLE
    ? `${title.slice(0, MAX_TITLE - 1).trimEnd()}…`
    : title;
}

function postBody(feedback: Feedback): string {
  const from = feedback.sender;
  const details = [
    from &&
      `- Twitch: [${from.login}](<https://twitch.tv/${from.login}>) · \`${from.id}\``,
    feedback.page && `- Page: ${feedback.page}`,
    `- App: Deatch ${feedback.appVersion}`,
    `- Windows: ${feedback.os}`,
    `- Language: ${feedback.language}`,
  ].filter(Boolean);
  return [feedback.message, "", "**Details**", ...details].join("\n");
}

export function discordMessage(feedback: Feedback, tags: Tags = {}) {
  const tag = tags[feedback.kind];
  return {
    thread_name: postTitle(feedback, Boolean(tag)),
    applied_tags: tag ? [tag] : [],
    allowed_mentions: { parse: [] },
    content: postBody(feedback),
  };
}
