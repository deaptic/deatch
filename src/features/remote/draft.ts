import type { RemoteConfig, RemoteSwitch } from "../../shared/types/index.ts";

export type Draft = {
  off: RemoteSwitch[];
  paused: boolean;
  notice: string;
};

export const draftOf = (config: RemoteConfig): Draft => ({
  off: config.off,
  paused: config.update.paused,
  notice: config.notice?.en ?? "",
});

function noticeOf(draft: Draft, current: RemoteConfig, now: number) {
  const en = draft.notice.trim();
  if (!en) return null;
  const id =
    current.notice?.en === en ? current.notice.id : `n${now.toString(36)}`;
  return { id, en };
}

export const configOf = (
  draft: Draft,
  current: RemoteConfig,
  now: number,
): RemoteConfig => ({
  off: draft.off,
  notice: noticeOf(draft, current, now),
  update: { paused: draft.paused },
});
