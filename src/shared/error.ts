import { type MessageKey, t } from "./i18n/index.ts";
import type { AppError } from "./types/index.ts";

type GenericKind = Exclude<AppError["kind"], "helix">;

const MESSAGES: Record<GenericKind, MessageKey> = {
  notAuthenticated: "ERROR_NOT_AUTHENTICATED_ERROR",
  http: "ERROR_NETWORK_ERROR",
  auth: "ERROR_AUTH_ERROR",
  missingScope: "ERROR_MISSING_SCOPE_ERROR",
  discord: "ERROR_DISCORD_ERROR",
  io: "ERROR_IO_ERROR",
  invalid: "ERROR_INVALID_RESPONSE_ERROR",
  rateLimited: "ERROR_RATE_LIMITED_ERROR",
  unavailable: "ERROR_UNAVAILABLE_ERROR",
  unreachable: "ERROR_NETWORK_ERROR",
};

export function isAppError(e: unknown): e is AppError {
  return (
    typeof e === "object" &&
    e !== null &&
    "kind" in e &&
    (e.kind === "helix" || Object.hasOwn(MESSAGES, String(e.kind)))
  );
}

export function errorDetail(e: AppError): string {
  if (!("message" in e)) return e.kind;
  if (e.kind === "helix") {
    return `helix ${e.message.status}: ${e.message.message}`;
  }
  const detail = typeof e.message === "string" ? e.message : e.message.scope;
  return `${e.kind}: ${detail}`;
}

export function errorMessage(e: unknown): string {
  if (!isAppError(e)) return e instanceof Error ? e.message : String(e);
  return e.kind === "helix" ? e.message.message : t(MESSAGES[e.kind]);
}
