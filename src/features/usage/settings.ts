import { METRIC_TEXT } from "../../shared/usage.ts";

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isEmptyContainer = (value: unknown) =>
  Array.isArray(value)
    ? value.length === 0
    : isPlainObject(value) && Object.keys(value).length === 0;

const sizeOf = (value: unknown) =>
  Array.isArray(value)
    ? value.length
    : isPlainObject(value)
      ? Object.keys(value).length
      : 0;

function textOf(value: unknown): string {
  if (typeof value === "boolean" || typeof value === "number") {
    return String(value);
  }
  return typeof value === "string" && METRIC_TEXT.test(value)
    ? value
    : "changed";
}

export function changedSettings(
  current: unknown,
  defaults: unknown,
  path = "",
): Record<string, string> {
  if (isEmptyContainer(defaults)) {
    const size = sizeOf(current);
    return size > 0 ? { [path]: `changed:${size}` } : {};
  }
  if (isPlainObject(defaults) && isPlainObject(current)) {
    return Object.assign(
      {},
      ...Object.keys(defaults).map((key) =>
        changedSettings(
          current[key],
          defaults[key],
          path ? `${path}.${key}` : key,
        ),
      ),
    );
  }
  if (JSON.stringify(current) === JSON.stringify(defaults)) return {};
  return { [path]: textOf(current) };
}
