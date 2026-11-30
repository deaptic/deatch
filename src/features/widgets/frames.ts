import type {
  BttvUserUpdated,
  ExternalBadge,
  FfzRoomBadges,
  User,
} from "../../shared/types/index.ts";
import type { CheermoteMap, EmoteMap } from "../emotes/index.ts";
import type { BadgeMap, FeedMessage } from "../feed/index.ts";
import type { ChatStyle, ProvidersPreferences } from "../preferences/index.ts";
import type { Me } from "./sample.ts";
import type { SevenTvWidgetUser } from "./model.ts";

export type Frame =
  | { topic: "style"; style: ChatStyle }
  | {
      topic: "assets";
      emotes: EmoteMap;
      cheermotes: CheermoteMap;
      badges: BadgeMap;
      me: Me | null;
      providers: ProvidersPreferences;
      ffzRoom: FfzRoomBadges | null;
    }
  | {
      topic: "entries";
      entries: FeedMessage[];
      users: User[];
      bttv: { users: BttvUserUpdated[]; badges: ExternalBadge[] };
      sevenTv: SevenTvWidgetUser[];
      ffzBadges: ExternalBadge[];
    };
