const MAX_TITLE = 100;
const FINGERPRINT = /^[0-9a-f]{16}$/;

export type ErrorReport = {
  fingerprint: string;
  source: string;
  message: string;
  appVersion: string;
  os: string;
};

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
  return { fingerprint, source, message, appVersion, os };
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
      `- First seen: ${where(report)}`,
    ].join("\n"),
  };
}

export function repeatLine(report: ErrorReport) {
  return {
    allowed_mentions: { parse: [] },
    content: `Again: ${where(report)}`,
  };
}
