import type {
  CounterName,
  LabeledCounterName,
  Metrics,
  TwitchStatus,
} from "../../shared/usage.ts";

export type DayRecord = {
  day: string;
  active: boolean;
  sent: boolean;
  minutes: number;
  errors: number;
  crashed: boolean;
  pinned: number;
  wentLive: boolean;
  counters: Partial<Record<CounterName, number>>;
  labeled: Partial<Record<LabeledCounterName, Record<string, number>>>;
};

const KEPT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_DAYS = 30.44;
const MAX_COUNT = 99;

export const dayOf = (date: Date): string => date.toLocaleDateString("sv");

export const hourOf = (date: Date): string =>
  String(date.getHours()).padStart(2, "0");

const blank = (day: string): DayRecord => ({
  day,
  active: false,
  sent: false,
  minutes: 0,
  errors: 0,
  crashed: false,
  pinned: 0,
  wentLive: false,
  counters: {},
  labeled: {},
});

export const fromStored = (
  stored: Partial<DayRecord> & { day: string },
): DayRecord => ({
  ...blank(stored.day),
  ...stored,
});

export function update(
  records: DayRecord[],
  day: string,
  change: (record: DayRecord) => DayRecord,
): DayRecord[] {
  const known = records.some((r) => r.day === day);
  const all = known ? records : [...records, blank(day)];
  return all
    .map((r) => (r.day === day ? change(r) : r))
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(-KEPT_DAYS);
}

export const count =
  (name: CounterName) =>
  (r: DayRecord): DayRecord => ({
    ...r,
    counters: { ...r.counters, [name]: (r.counters[name] ?? 0) + 1 },
  });

export const countLabeled =
  (name: LabeledCounterName, label: string) =>
  (r: DayRecord): DayRecord => {
    const labels = r.labeled[name] ?? {};
    return {
      ...r,
      labeled: {
        ...r.labeled,
        [name]: { ...labels, [label]: (labels[label] ?? 0) + 1 },
      },
    };
  };

export const activeMinute =
  (hour: string) =>
  (r: DayRecord): DayRecord =>
    countLabeled(
      "engagement.active_hours",
      hour,
    )({ ...r, active: true, minutes: r.minutes + 1 });

export type Run = { day: string; startedAt: number };

const isRun = (value: unknown): value is Run =>
  typeof value === "object" &&
  value !== null &&
  "day" in value &&
  typeof value.day === "string" &&
  "startedAt" in value &&
  typeof value.startedAt === "number";

const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function runFrom(stored: string | null): Run | null {
  if (stored === null) return null;
  if (DAY_ONLY.test(stored)) {
    return { day: stored, startedAt: Date.parse(stored) };
  }
  try {
    const value: unknown = JSON.parse(stored);
    return isRun(value) ? value : null;
  } catch {
    return null;
  }
}

export function crashedDay(
  lastRun: Run | null,
  shutdownAt: number | null,
): string | null {
  if (!lastRun) return null;
  const windowsShutDown = shutdownAt !== null && shutdownAt > lastRun.startedAt;
  return windowsShutDown ? null : lastRun.day;
}

export const unsent = (records: DayRecord[], today: string): DayRecord[] =>
  records.filter((r) => r.day < today && !r.sent);

export function nextToSend(
  records: DayRecord[],
  today: string,
): { skipped: string[]; next: DayRecord | null } {
  const waiting = unsent(records, today);
  const index = waiting.findIndex((r) => r.active);
  const skipped = index === -1 ? waiting : waiting.slice(0, index);
  return { skipped: skipped.map((r) => r.day), next: waiting[index] ?? null };
}

export function activeDays(
  records: DayRecord[],
  day: string,
  window: number,
): number {
  const end = Date.parse(day);
  return records.filter((r) => {
    const age = (end - Date.parse(r.day)) / DAY_MS;
    return r.active && age >= 0 && age < window;
  }).length;
}

export const capped = (count: number): number =>
  Math.min(Math.max(Math.floor(count), 0), MAX_COUNT);

export function installMonths(firstUsedAt: string, now: number): number {
  const days = (now - Date.parse(firstUsedAt)) / DAY_MS;
  return Number.isFinite(days) ? capped(days / MONTH_DAYS) : 0;
}

export function installDays(firstUsedAt: string, now: number): number {
  const days = (now - Date.parse(firstUsedAt)) / DAY_MS;
  return Number.isFinite(days) ? Math.max(Math.floor(days), 0) : 0;
}

export const twitchStatus = (broadcasterType: string): TwitchStatus =>
  broadcasterType === "affiliate" || broadcasterType === "partner"
    ? broadcasterType
    : "none";

export function dayMetrics(
  records: DayRecord[],
  record: DayRecord,
): Pick<Metrics, "counter" | "quantity" | "boolean" | "labeled_counter"> {
  return {
    quantity: {
      "engagement.active_minutes": record.minutes,
      "engagement.days_used_7d": activeDays(records, record.day, 7),
      "engagement.days_used_28d": activeDays(records, record.day, 28),
      "channels.pinned": capped(record.pinned),
    },
    counter: { ...record.counters, "app.errors": record.errors },
    labeled_counter: record.labeled,
    boolean: {
      "app.crashed": record.crashed,
      "stream.went_live": record.wentLive,
    },
  };
}
