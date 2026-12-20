/**
 * iCalendar (RFC 5545) rendering for school events and assignment due dates.
 *
 * Pure: no database, no clock and no library. The caller supplies `now` so the
 * same inputs always produce the same file.
 */

export interface CalendarEntry {
  uid: string;
  title: string;
  /** "YYYY-MM-DDTHH:mm:ss" wall time in the school's time zone, or "YYYY-MM-DD" for an all-day item. */
  startsAt: string;
  /** Same format as startsAt; null for an all-day item or when unknown. */
  endsAt: string | null;
  allDay: boolean;
  location?: string | null;
  description?: string | null;
}

const PRODID = "-//BrightPath//K-12//EN";
const UID_DOMAIN = "brightpath.local";
/** RFC 5545: content lines are folded at 75 octets, continuation lines included. */
const MAX_LINE_OCTETS = 75;
const DAY_MS = 86_400_000;

const encoder = new TextEncoder();

/** Escape a TEXT value: backslash, semicolon, comma and line breaks. */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Split a content line into physical lines of at most 75 octets, never inside a character. */
function fold(line: string): string[] {
  const chunks: string[] = [];
  let current = "";
  let used = 0;
  let limit = MAX_LINE_OCTETS;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (current !== "" && used + size > limit) {
      chunks.push(current);
      current = "";
      used = 0;
      // The leading space of a continuation line counts towards the limit.
      limit = MAX_LINE_OCTETS - 1;
    }
    current += char;
    used += size;
  }
  chunks.push(current);
  return chunks.map((chunk, index) => (index === 0 ? chunk : ` ${chunk}`));
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, "0");
}

function formatUtc(date: Date): string {
  return (
    `${pad(date.getUTCFullYear(), 4)}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/** "YYYY-MM-DD" (or the date part of a longer value) as the iCalendar DATE form. */
function dateValue(value: string): string {
  return value.slice(0, 10).replace(/-/g, "");
}

function nextDateValue(value: string): string {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return dateValue(new Date(Date.UTC(y, m - 1, d + 1)).toISOString());
}

const WALL_TIME = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;

interface WallParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/** The wall clock an instant shows in `timeZone`, or null when the zone is not usable. */
function partsInZone(instant: number, timeZone: string): WallParts | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(new Date(instant));
    const number = (type: string): number => Number(parts.find((part) => part.type === type)?.value);
    return {
      year: number("year"),
      month: number("month"),
      day: number("day"),
      hour: number("hour") % 24,
      minute: number("minute"),
      second: number("second"),
    };
  } catch {
    return null;
  }
}

/** Milliseconds to add to an instant to get its wall clock as if it were UTC. */
function zoneOffset(instant: number, timeZone: string): number {
  const parts = partsInZone(instant, timeZone);
  if (!parts) return 0;
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return wall - instant;
}

/**
 * Convert a wall time in `timeZone` to the matching UTC instant, across
 * daylight-saving changes:
 * - an ambiguous time (the hour that repeats) takes the first, still-DST occurrence;
 * - a time that does not exist (the skipped hour) uses the offset in force before
 *   the change, so it lands just after the gap;
 * - an unusable zone falls back to treating the wall time as UTC.
 */
function wallToUtc(wall: string, timeZone: string): Date {
  const match = WALL_TIME.exec(wall);
  if (!match) {
    const parsed = Date.parse(wall);
    return new Date(Number.isNaN(parsed) ? 0 : parsed);
  }
  const wanted: WallParts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6] ?? 0),
  };
  const asUtc = Date.UTC(
    wanted.year,
    wanted.month - 1,
    wanted.day,
    wanted.hour,
    wanted.minute,
    wanted.second,
  );
  // Offsets either side of any transition near this wall time.
  const before = zoneOffset(asUtc - DAY_MS, timeZone);
  const after = zoneOffset(asUtc + DAY_MS, timeZone);
  const candidates = [asUtc - before, asUtc - after];
  const valid = candidates.filter((candidate) => {
    const parts = partsInZone(candidate, timeZone);
    return (
      parts !== null &&
      parts.year === wanted.year &&
      parts.month === wanted.month &&
      parts.day === wanted.day &&
      parts.hour === wanted.hour &&
      parts.minute === wanted.minute &&
      parts.second === wanted.second
    );
  });
  if (valid.length > 0) return new Date(Math.min(...valid));
  // The wall time falls in a gap: use the offset in force before the change.
  return new Date(asUtc - before);
}

/** Render one calendar as an .ics document. */
export function buildIcs(
  calendarName: string,
  entries: CalendarEntry[],
  timeZone: string,
  now: Date,
): string {
  const stamp = formatUtc(now);
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${PRODID}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(calendarName)}`,
  ];

  for (const entry of entries) {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${escapeText(entry.uid)}@${UID_DOMAIN}`);
    lines.push(`DTSTAMP:${stamp}`);
    if (entry.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${dateValue(entry.startsAt)}`);
      lines.push(`DTEND;VALUE=DATE:${nextDateValue(entry.startsAt)}`);
    } else {
      lines.push(`DTSTART:${formatUtc(wallToUtc(entry.startsAt, timeZone))}`);
      if (entry.endsAt) lines.push(`DTEND:${formatUtc(wallToUtc(entry.endsAt, timeZone))}`);
    }
    lines.push(`SUMMARY:${escapeText(entry.title)}`);
    if (entry.location) lines.push(`LOCATION:${escapeText(entry.location)}`);
    if (entry.description) lines.push(`DESCRIPTION:${escapeText(entry.description)}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.flatMap(fold).join("\r\n") + "\r\n";
}
