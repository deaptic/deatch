import { z } from "zod";
import { KINDS, MAX_MESSAGE } from "../../src/shared/feedback.ts";
import { optional, PAGE, text } from "./schema.ts";

const MAX_TITLE = 100;
const TWITCH_ID = /^\d{1,20}$/;
const TWITCH_LOGIN = /^[a-z0-9_]{1,25}$/i;

export const FeedbackSchema = z.object({
  kind: z.enum(KINDS),
  message: text(MAX_MESSAGE),
  appVersion: text(32),
  os: text(100),
  language: text(16),
  page: optional(PAGE),
  sender: z
    .object({
      id: z.string().regex(TWITCH_ID),
      login: z.string().regex(TWITCH_LOGIN),
    })
    .nullish()
    .transform((sender) => sender ?? null),
});

export type Feedback = z.infer<typeof FeedbackSchema>;
export type Kind = Feedback["kind"];
export type Tags = Partial<Record<Kind, string>>;

const TITLES: Record<Kind, string> = {
  bug: "Bug",
  feature: "Feature",
  other: "Other",
};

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
