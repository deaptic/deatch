import { matchesQuery } from "../shared/textQuery.ts";

export type ListPage<T> = {
  items: T[];
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
};

export function listPage<T>(
  all: readonly T[],
  textOf: (item: T) => string,
  query: string,
  page: number,
  size: number,
): ListPage<T> {
  const matching = all.filter((item) => matchesQuery(query, textOf(item)));
  const pages = Math.max(1, Math.ceil(matching.length / size));
  const current = Math.min(Math.max(0, page), pages - 1);
  const start = current * size;
  const items = matching.slice(start, start + size);
  return {
    items,
    page: current,
    pages,
    from: items.length ? start + 1 : 0,
    to: start + items.length,
    total: matching.length,
  };
}
