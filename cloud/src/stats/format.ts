export type Row = Record<string, string | number>;

const MAX_CONTENT = 1990;
const BUSIEST_HOURS = 3;

export const numberOf = (value: unknown): number => Number(value) || 0;

export const valueOf = (rows: Row[]): number => numberOf(rows[0]?.value);

export const tenth = (value: number): number => Math.round(value * 10) / 10;

export const keysOf = (rows: Row[], column: string): string[] => [
  ...new Set(rows.map((row) => String(row[column]))),
];

export const cell = (rows: Row[], match: Row, field: string): number =>
  numberOf(
    rows.find((row) =>
      Object.entries(match).every(([column, value]) => row[column] === value),
    )?.[field],
  );

export function shares(rows: Row[], limit = rows.length): string {
  const total = rows.reduce((sum, row) => sum + numberOf(row.count), 0);
  if (total === 0) return "no data";
  return rows
    .slice(0, limit)
    .map(
      (row) =>
        `${row.label} ${Math.round((numberOf(row.count) / total) * 100)}%`,
    )
    .join(" · ");
}

export function table(rows: Row[], columns: string[]): string[] {
  if (rows.length === 0) return ["  no data"];
  const cells = rows.map((row) =>
    columns.map((column) => String(row[column] ?? "")),
  );
  const widths = columns.map((_, i) =>
    Math.max(...cells.map((row) => row[i]!.length)),
  );
  return cells.map(
    (row) => "  " + row.map((cell, i) => cell.padEnd(widths[i]!)).join("   "),
  );
}

export function versus(now: number, before: number | null, unit = ""): string {
  if (before === null) return "";
  const difference = tenth(now - before);
  if (difference === 0) return " (same)";
  return ` (${difference > 0 ? "+" : ""}${difference}${unit})`;
}

export function statsMessage(text: string) {
  const fence = "```";
  const room = MAX_CONTENT - fence.length * 2 - 2;
  return {
    content: `${fence}\n${text.slice(0, room)}\n${fence}`,
    allowed_mentions: { parse: [] },
  };
}

export const busiestHours = (rows: Row[]): string =>
  shares(
    rows.map((row) => ({ ...row, label: `${row.label}:00` })),
    BUSIEST_HOURS,
  );
