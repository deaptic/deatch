import type { ExternalBadge, FfzBadges } from "../../shared/types/index.ts";

export function ffzBadgesByUser({ badges, users }: FfzBadges): ExternalBadge[] {
  return badges.flatMap((badge) =>
    (users[String(badge.id)] ?? []).map((userId) => ({
      userId,
      title: badge.title,
      url: badge.url,
    })),
  );
}
