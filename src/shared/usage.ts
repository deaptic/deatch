export const METRIC_TYPES = [
  "counter",
  "quantity",
  "boolean",
  "labeled_counter",
  "labeled_quantity",
  "labeled_string",
] as const;

export type MetricType = (typeof METRIC_TYPES)[number];

type Metric = { type: MetricType; description: string };

export const METRICS = {
  "engagement.active_minutes": {
    type: "quantity",
    description: "Minutes with a click or key press in Deatch.",
  },
  "engagement.days_used_7d": {
    type: "quantity",
    description: "Days Deatch was used in the last 7 days, this one included.",
  },
  "engagement.days_used_28d": {
    type: "quantity",
    description: "Days Deatch was used in the last 28 days, this one included.",
  },
  "channels.pinned": {
    type: "quantity",
    description: "Channels pinned to the channel list, up to 99.",
  },
  "stream.went_live": {
    type: "boolean",
    description: "Your own channel was live at some point that day.",
  },
  "app.errors": {
    type: "counter",
    description: "Errors the app logged.",
  },
  "app.unreachable": {
    type: "labeled_counter",
    description:
      "Requests that could not reach a service, by app command, like ffzGetGlobalEmotes.",
  },
  "app.refused": {
    type: "labeled_counter",
    description:
      "Requests Twitch turned down, by app command and status, like sendShoutout 429.",
  },
  "app.crashed": {
    type: "boolean",
    description: "The app did not close cleanly.",
  },
  "app.started": {
    type: "counter",
    description: "Times Deatch started with a Twitch account signed in.",
  },
  "channel.opened": {
    type: "counter",
    description: "Times a channel was opened.",
  },
  "chat.messages_sent": {
    type: "counter",
    description: "Chat messages sent from the composer.",
  },
  "chat.translated": {
    type: "counter",
    description: "Chat messages translated with AI.",
  },
  "whisper.sent": {
    type: "counter",
    description: "Whispers sent.",
  },
  "emote_picker.opened": {
    type: "counter",
    description: "Times the emote picker was opened.",
  },
  "quick_switch.opened": {
    type: "counter",
    description: "Times quick switch was opened.",
  },
  "trigger.replied": {
    type: "counter",
    description: "Replies a trigger posted.",
  },
  "timer.posted": {
    type: "counter",
    description: "Messages a timer posted.",
  },
  "moderation.actions": {
    type: "counter",
    description: "Bans, timeouts, unbans and deleted messages.",
  },
  "inbox.opened": {
    type: "counter",
    description: "Times the inbox was opened.",
  },
  "explore.opened": {
    type: "counter",
    description: "Times Explore was opened.",
  },
  "link.connected": {
    type: "counter",
    description: "Times the Link browser extension connected.",
  },
  "widget.saved": {
    type: "counter",
    description: "OBS widgets added.",
  },
  "user_card.opened": {
    type: "counter",
    description: "Times a user card was opened.",
  },
  "whats_new.opened": {
    type: "counter",
    description: "Times the What's new page was opened.",
  },
  "feedback.sent": {
    type: "counter",
    description: "Feedback messages sent.",
  },
  "engagement.active_hours": {
    type: "labeled_counter",
    description: "Minutes with a click or key press, by local hour 00-23.",
  },
  "promo.shown": {
    type: "labeled_counter",
    description: "Times each promo was shown, by promo.",
  },
  "promo.clicked": {
    type: "labeled_counter",
    description: "Times each promo's button was pressed, by promo.",
  },
  "promo.dismissed": {
    type: "labeled_counter",
    description: "Times each promo was dismissed, by promo.",
  },
  "onboarding.first_use_day": {
    type: "labeled_quantity",
    description:
      "Days after install that a counter above first happened. Sent once per counter.",
  },
  "settings.changed": {
    type: "labeled_string",
    description:
      "Settings changed from their default, weekly. Text and lists send only changed:<count>.",
  },
} as const satisfies Record<string, Metric>;

export type MetricName = keyof typeof METRICS;

type NamesOf<T extends MetricType> = {
  [K in MetricName]: (typeof METRICS)[K]["type"] extends T ? K : never;
}[MetricName];

export type CounterName = NamesOf<"counter">;
export type QuantityName = NamesOf<"quantity">;
export type BooleanName = NamesOf<"boolean">;
export type LabeledCounterName = NamesOf<"labeled_counter">;

export const TWITCH_STATUSES = ["none", "affiliate", "partner"] as const;
export type TwitchStatus = (typeof TWITCH_STATUSES)[number];

export type Metrics = {
  counter: Partial<Record<CounterName, number>>;
  quantity: Partial<Record<QuantityName, number>>;
  boolean: Partial<Record<BooleanName, boolean>>;
  labeled_counter: Partial<Record<LabeledCounterName, Record<string, number>>>;
  labeled_quantity: Partial<
    Record<NamesOf<"labeled_quantity">, Record<string, number>>
  >;
  labeled_string: Partial<
    Record<NamesOf<"labeled_string">, Record<string, string>>
  >;
};

export type Ping = {
  ping: { day: string };
  client: {
    language: string;
    twitch_status: TwitchStatus;
    months_since_install: number;
  };
  metrics: Metrics;
};

export const METRIC_LABEL = /^[A-Za-z0-9._-]{1,60}$/;
export const METRIC_TEXT = /^[A-Za-z0-9._+:-]{1,24}$/;
export const MAX_LABELS = 100;
export const MAX_NUMBER = 1_000_000;
