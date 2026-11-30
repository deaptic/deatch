const MAX_TITLE = 100;
const FINGERPRINT = /^[0-9a-f]{16}$/;
const LOCATION = /^[A-Za-z0-9_./-]{1,150}:\d{1,6}$/;
const PAGE = /^[a-z0-9/-]{1,40}$/;

export type ErrorReport = {
  fingerprint: string;
  source: string;
  message: string;
  appVersion: string;
  os: string;
  location: string | null;
  page: string | null;
};

const matching = (value: unknown, pattern: RegExp) =>
  typeof value === "string" && pattern.test(value) ? value : null;

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

export function parseReport(body: unknown): ErrorReport | null {
  if (typeof body !== "object" || body === null) return null;
  const raw = body as Record<string, unknown>;
  const fingerprint =
    typeof raw.fingerprint === "string" && FINGERPRINT.test(raw.fingerprint)
      ? raw.fingerprint
      : null;
  const source = text(raw.source, 120);
  const message = text(raw.message, 300);
  const appVersion = text(raw.appVersion, 32);
  const os = text(raw.os, 100);
  if (!fingerprint || !source || !message || !appVersion || !os) return null;
  const location = matching(raw.location, LOCATION);
  const page = matching(raw.page, PAGE);
  return { fingerprint, source, message, appVersion, os, location, page };
}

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
