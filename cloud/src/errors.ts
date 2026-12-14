import { z } from "zod";
import { optional, PAGE, text } from "./schema.ts";

const MAX_TITLE = 100;
const FINGERPRINT = /^[0-9a-f]{16}$/;
const LOCATION = /^[A-Za-z0-9_./-]{1,150}:\d{1,6}$/;

export const ErrorReportSchema = z.object({
  fingerprint: z.string().regex(FINGERPRINT),
  source: text(120),
  message: text(300),
  appVersion: text(32),
  os: text(100),
  location: optional(LOCATION),
  page: optional(PAGE),
});

export type ErrorReport = z.infer<typeof ErrorReportSchema>;

const where = (report: ErrorReport) =>
  `Deatch ${report.appVersion} · ${report.os}`;

export function newPost(report: ErrorReport, tag?: string) {
  const title = report.message.replace(/\s+/g, " ");
  return {
    thread_name:
      title.length > MAX_TITLE
        ? `${title.slice(0, MAX_TITLE - 1).trimEnd()}…`
        : title,
    applied_tags: tag ? [tag] : [],
    allowed_mentions: { parse: [] },
    content: [
      report.message,
      "",
      "**Details**",
      `- Where: ${report.source}`,
      report.location && `- Code: ${report.location}`,
      report.page && `- Page: ${report.page}`,
      `- First seen: ${where(report)}`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function repeatLine(report: ErrorReport) {
  return {
    allowed_mentions: { parse: [] },
    content: `Again: ${where(report)}`,
  };
}
