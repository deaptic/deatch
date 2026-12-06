import {
  discordConnect,
  discordDisconnect,
  discordSetActivity,
} from "../platform/discord.ts";
import type { SetActivityParams } from "../shared/types/index.ts";
import {
  buildPresence,
  type PresenceContext,
  presenceMode,
} from "./presence.ts";

let activityMode: string | null = null;
let activityStartedAt = Math.floor(Date.now() / 1000);

let connected = false;
let connecting: Promise<boolean> | null = null;
let lastSerialized: string | null = null;
let pendingTimer: ReturnType<typeof setTimeout> | undefined;
let pendingActivity: SetActivityParams | null = null;

function connect(): Promise<boolean> {
  if (connected) return Promise.resolve(true);
  connecting ??= open().finally(() => (connecting = null));
  return connecting;
}

async function open(): Promise<boolean> {
  try {
    if (!(await discordConnect())) return false;
    connected = true;
    lastSerialized = null;
    if (activityMode === null) {
      await disconnect();
      return false;
    }
    return true;
  } catch {
    connected = false;
    return false;
  }
}

async function disconnect(): Promise<void> {
  clearTimeout(pendingTimer);
  pendingTimer = undefined;
  pendingActivity = null;
  activityMode = null;
  if (!connected) return;
  try {
    await discordDisconnect();
  } catch {}
  connected = false;
  lastSerialized = null;
}

const UPDATE_DEBOUNCE_MS = 1500;
const MIN_SEND_GAP_MS = 4000;
let lastSentAt = -Infinity;

function scheduleActivity(activity: SetActivityParams): void {
  pendingActivity = activity;
  if (pendingTimer !== undefined) return;
  const wait = Math.max(
    UPDATE_DEBOUNCE_MS,
    lastSentAt + MIN_SEND_GAP_MS - Date.now(),
  );
  const timer = setTimeout(() => void flushPending(timer), wait);
  pendingTimer = timer;
}

async function flushPending(
  timer: ReturnType<typeof setTimeout>,
): Promise<void> {
  const next = pendingActivity;
  if (next) await flush(next);
  if (pendingTimer !== timer) return;
  pendingTimer = undefined;
  const queued = pendingActivity;
  pendingActivity = null;
  if (queued && queued !== next) scheduleActivity(queued);
}

async function flush(activity: SetActivityParams): Promise<void> {
  if (!connected && !(await connect())) return;
  const serialized = JSON.stringify(activity);
  if (serialized === lastSerialized) return;
  try {
    await discordSetActivity(activity);
    lastSerialized = serialized;
    lastSentAt = Date.now();
  } catch {
    connected = false;
    lastSerialized = null;
  }
}

export function start(): () => void {
  return () => void disconnect();
}

export function applyPresence(ctx: PresenceContext): void {
  const mode = presenceMode(ctx);
  if (mode === null) {
    activityMode = null;
    void disconnect();
    return;
  }
  if (mode !== activityMode) {
    activityMode = mode;
    activityStartedAt = Math.floor(Date.now() / 1000);
  }
  scheduleActivity(buildPresence(ctx, { startedAt: activityStartedAt }));
  void connect();
}
