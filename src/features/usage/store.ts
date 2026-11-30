import * as storage from "../../platform/storage.ts";
import { STORAGE_KEYS } from "../../platform/storageKeys.ts";
import type { CounterName, LabeledCounterName } from "../../shared/usage.ts";
import {
  count,
  countLabeled,
  dayOf,
  type DayRecord,
  fromStored,
  installDays,
  update,
} from "./days.ts";

type Milestone = { days: number; sent: boolean };

const MINUTE_MS = 60_000;

export const today = () => dayOf(new Date());

export function load(): DayRecord[] {
  const stored = storage.read(STORAGE_KEYS.usageDays);
  return Array.isArray(stored)
    ? stored
        .filter(
          (r): r is DayRecord =>
            typeof r === "object" && r !== null && typeof r.day === "string",
        )
        .map(fromStored)
    : [];
}

export function change(day: string, edit: (r: DayRecord) => DayRecord): void {
  storage.write(STORAGE_KEYS.usageDays, update(load(), day, edit));
}

function milestones(): Record<string, Milestone> {
  const stored = storage.read(STORAGE_KEYS.usageMilestones);
  return typeof stored === "object" && stored !== null
    ? (stored as Record<string, Milestone>)
    : {};
}

export function mark(name: CounterName): void {
  change(today(), count(name));
  const known = milestones();
  if (known[name]) return;
  const firstUsedAt = storage.readText(STORAGE_KEYS.firstUsedAt) ?? "";
  storage.write(STORAGE_KEYS.usageMilestones, {
    ...known,
    [name]: { days: installDays(firstUsedAt, Date.now()), sent: false },
  });
}

export function markLabeled(name: LabeledCounterName, label: string): void {
  change(today(), countLabeled(name, label));
}

export const unsentFirstUses = (): Record<string, number> =>
  Object.fromEntries(
    Object.entries(milestones())
      .filter(([, m]) => !m.sent)
      .map(([name, m]) => [name, m.days]),
  );

export function milestonesSent(names: string[]): void {
  const known = milestones();
  for (const name of names) if (known[name]) known[name].sent = true;
  storage.write(STORAGE_KEYS.usageMilestones, known);
}

let lastMinute = 0;

export function noteActive(): void {
  const minute = Math.floor(Date.now() / MINUTE_MS);
  if (minute === lastMinute) return;
  lastMinute = minute;
  change(today(), (r) => ({ ...r, active: true, minutes: r.minutes + 1 }));
}

export function noteError(): void {
  change(today(), (r) => ({ ...r, errors: r.errors + 1 }));
}
