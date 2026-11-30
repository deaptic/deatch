import type { SetActivityParams, Stream, User } from "../shared/types/index.ts";
import { formatCount } from "../shared/format/stream.ts";
import { categoryUrl, channelUrl } from "../shared/twitchUrl.ts";
import { t } from "../shared/i18n/index.ts";
import { LATEST_RELEASE_URL } from "../shared/changelog.ts";

const clamp = (s: string, max: number) =>
  s.length > max
    ? s.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/, "") + "…"
    : s;

export type PresenceContext = {
  enabled: boolean;
  away: boolean;
  authenticated: boolean;
  channel: User | null;
  exploreOpen: boolean;
  exploreCategory: string | null;
  liveStreams: Stream[];
};

type PresenceSession = { startedAt: number };

const getApp = () => ({
  label: t("PRESENCE_GET_APP_LABEL"),
  url: LATEST_RELEASE_URL,
});

function activeChannel(ctx: PresenceContext): User | null {
  return ctx.exploreOpen ? null : ctx.channel;
}

export function presenceMode(ctx: PresenceContext): string | null {
  if (!ctx.enabled || !ctx.authenticated) return null;
  if (ctx.away) return "away";
  const ch = activeChannel(ctx);
  return ch ? `ch:${ch.id}` : "browsing";
}

export function buildPresence(
  ctx: PresenceContext,
  session: PresenceSession,
): SetActivityParams {
  if (ctx.away) {
    const app = t("PRESENCE_APP_STATUS");
    return {
      details: app,
      largeImage: "chat",
      largeText: app,
      buttons: [getApp()],
    };
  }
  const ch = activeChannel(ctx);
  if (!ch) {
    const category = ctx.exploreOpen ? ctx.exploreCategory : null;
    const browsing = t("PRESENCE_BROWSING_STATUS");
    return {
      details: browsing,
      stateText: category ?? undefined,
      stateUrl: category ? categoryUrl(category) : undefined,
      largeImage: "browsing",
      largeText: browsing,
      startedAt: session.startedAt,
      buttons: [getApp()],
    };
  }
  const stream = ctx.liveStreams.find((s) => s.user.id === ch.id);
  const gameName = stream?.game.name;
  const audience = stream && {
    game: gameName ?? "",
    hasGame: gameName ? "yes" : "no",
    count: stream.viewerCount,
    viewers: formatCount(stream.viewerCount),
  };
  const stateText = audience
    ? t("PRESENCE_LIVE_STATUS", audience)
    : t("PRESENCE_OFFLINE_STATUS");
  const streamStartedAt = stream
    ? Math.floor(new Date(stream.startedAt).getTime() / 1000)
    : undefined;
  const url = channelUrl(ch.login);
  return {
    details: ch.displayName || ch.login,
    detailsUrl: url,
    stateText,
    stateUrl: gameName ? categoryUrl(gameName) : undefined,
    largeImage: ch.profileImageUrl || "chat",
    largeText: stream?.title
      ? clamp(stream.title, 128)
      : ch.displayName || ch.login,
    largeUrl: url,
    startedAt: streamStartedAt,
    buttons: [{ label: t("PRESENCE_OPEN_ON_TWITCH_LABEL"), url }, getApp()],
  };
}
