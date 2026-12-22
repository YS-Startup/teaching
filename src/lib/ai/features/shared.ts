/**
 * Small helpers shared by feature definitions: JSON schema fragments, shape
 * checks for a provider's answer, and the defensive readers the offline
 * provider uses because it is handed an untyped payload.
 */

export const strings = { type: "array", items: { type: "string" } } as const;

export function str(value: unknown): value is string {
  return typeof value === "string";
}

export function strArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(str);
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Does the object have exactly these keys? A validator built with it turns
 * away an answer with a key the schema does not describe, as well as one
 * that is missing a key.
 */
export function hasKeys(value: Record<string, unknown>, keys: string[]): boolean {
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((key) => key in value);
}

/** A string, or the fallback when the payload does not hold one. */
export function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/** A finite number, or the fallback when the payload does not hold one. */
export function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** A whole count of zero or more. */
export function asCount(value: unknown): number {
  return Math.max(0, Math.round(asNumber(value, 0)));
}

export function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function times(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
