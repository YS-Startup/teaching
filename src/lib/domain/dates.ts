import type { Locale } from "@/lib/types";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Local calendar date of the server as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Today's calendar date in `timeZone` as YYYY-MM-DD; the server's date when the
 * zone is unusable, so a bad school setting cannot break a page.
 */
export function todayInZone(timeZone: string, now: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const get = (type: string) => formatted.find((part) => part.type === type)?.value ?? "";
    const iso = `${get("year")}-${get("month")}-${get("day")}`;
    return isIsoDate(iso) ? iso : todayISO(now);
  } catch {
    return todayISO(now);
  }
}

function parts(iso: string): [number, number, number] {
  const [y, m, d] = iso.split("-").map(Number);
  return [y, m, d];
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = parts(value);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Calendar arithmetic on YYYY-MM-DD, done in UTC so daylight saving cannot shift a day. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = parts(iso);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function isWeekday(iso: string): boolean {
  const [y, m, d] = parts(iso);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day !== 0 && day !== 6;
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = parts(from);
  const [ty, tm, td] = parts(to);
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000,
  );
}

/** The most recent `count` weekdays, oldest first, ending on or before `endISO`. */
export function lastSchoolDays(count: number, endISO: string): string[] {
  const days: string[] = [];
  let cursor = endISO;
  while (days.length < count) {
    if (isWeekday(cursor)) days.unshift(cursor);
    cursor = addDays(cursor, -1);
  }
  return days;
}

/** Human date in the given locale, for example "18 Dec 2026". */
export function formatDate(iso: string, locale: Locale = "en"): string {
  const [y, m, d] = parts(iso.slice(0, 10));
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatDateTime(isoDateTime: string, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(isoDateTime));
}
