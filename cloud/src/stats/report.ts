import type { Row } from "./format.ts";
import type { Period } from "./periods.ts";

export type Results<K extends string> = Record<K, Row[]>;

export type StatsReport<K extends string> = {
  periods(now: Date): { current: Period; previous: Period };
  queries(period: Period): Record<K, string>;
  text(current: Results<K>, previous: Results<K>, period: Period): string;
};
