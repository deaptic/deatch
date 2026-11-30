import { expect, test } from "vite-plus/test";
import type { RawShoutout } from "../../../platform/twitch/eventsubPayloads.ts";
import { mapShoutout, mapShoutoutReceive } from "./shoutout.ts";
import { titleOf } from "../event/title.ts";
import { NOTICE_TO_EVENT } from "../../../shared/moderateActions.ts";

const shoutout: RawShoutout = {
  broadcaster_user_id: "1",
  to_broadcaster_user_id: "9",
  to_broadcaster_user_login: "viewer1",
  to_broadcaster_user_name: "Viewer1",
  moderator_user_id: "2",
  moderator_user_login: "mod",
  moderator_user_name: "Mod",
  viewer_count: 120,
  started_at: "2026-10-01T00:00:00Z",
  cooldown_ends_at: "2026-10-01T00:02:00Z",
  target_cooldown_ends_at: "2026-10-01T01:00:00Z",
};

test("names who shouted out whom, the reach and the cooldowns", () => {
  const item = mapShoutout(shoutout, 0);
  expect(item.system_message).toBe("Shouted out Viewer1 (120 viewers)");
  expect(item.detail).toBe(
    "Next shoutout in 2m; Viewer1 can get another in 1h",
  );
  expect(item.chatter_user_id).toBe("2");
  expect(item.chatter_login).toBe("mod");
  expect(item.people).toStrictEqual([
    { id: "9", login: "viewer1", name: "Viewer1" },
  ]);
});

test("a received shoutout is worded for the channel it lands in", () => {
  const item = mapShoutoutReceive(
    {
      broadcaster_user_id: "1",
      from_broadcaster_user_id: "2",
      from_broadcaster_user_login: "lukenztv",
      from_broadcaster_user_name: "LukenzTV",
      viewer_count: 32,
    },
    0,
  );
  expect(item.chatter_name).toBe("LukenzTV");
  expect(item.system_message).toBe(
    "Shouted out this channel on their stream (32 viewers)",
  );
});

test("sent and received shoutouts get their own tag under the shoutout setting", () => {
  const sent = mapShoutout(shoutout, 0).notice_type;
  const received = mapShoutoutReceive(
    {
      broadcaster_user_id: "1",
      from_broadcaster_user_id: "2",
      from_broadcaster_user_login: "lukenztv",
      from_broadcaster_user_name: "LukenzTV",
      viewer_count: 32,
    },
    0,
  ).notice_type;
  expect(titleOf(sent)).toBe("FEED_EVENT_SHOUTOUT_SENT_TITLE");
  expect(titleOf(received)).toBe("FEED_EVENT_SHOUTOUT_RECEIVED_TITLE");
  expect(titleOf("shoutout")).toBe("FEED_EVENT_SHOUTOUT_TITLE");
  expect(NOTICE_TO_EVENT[sent]).toBe("shoutout");
  expect(NOTICE_TO_EVENT[received]).toBe("shoutout");
});
