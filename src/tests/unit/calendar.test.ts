import { describe, expect, it } from "vitest";
import { buildIcs, escapeText, type CalendarEntry } from "@/lib/domain/calendar";

const NOW = new Date("2026-05-01T12:00:00.000Z");

function entry(overrides: Partial<CalendarEntry> = {}): CalendarEntry {
  return {
    uid: "evt_1",
    title: "Parent-teacher conferences",
    startsAt: "2026-05-06T15:30:00",
    endsAt: "2026-05-06T19:00:00",
    allDay: false,
    location: "Classrooms",
    description: null,
    ...overrides,
  };
}

/** Physical lines, unfolded: a continuation line is one that starts with a space. */
function unfold(ics: string): string[] {
  const lines: string[] = [];
  for (const physical of ics.split("\r\n")) {
    if (physical === "") continue;
    if (physical.startsWith(" ") && lines.length > 0) {
      lines[lines.length - 1] += physical.slice(1);
    } else {
      lines.push(physical);
    }
  }
  return lines;
}

function octets(line: string): number {
  return new TextEncoder().encode(line).length;
}

describe("text escaping", () => {
  it("escapes backslash, semicolon, comma and newlines", () => {
    expect(escapeText("a\\b;c,d\ne")).toBe("a\\\\b\\;c\\,d\\ne");
    expect(escapeText("line one\r\nline two")).toBe("line one\\nline two");
    expect(escapeText("plain")).toBe("plain");
  });

  it("escapes the values written into the file", () => {
    const ics = buildIcs(
      "Maple Grove, K-8",
      [
        entry({
          title: "Science fair; bring a model, a poster\\or both",
          description: "First line\nSecond line",
          location: "Gym; main hall",
        }),
      ],
      "America/Los_Angeles",
      NOW,
    );
    const lines = unfold(ics);
    expect(lines).toContain("X-WR-CALNAME:Maple Grove\\, K-8");
    expect(lines).toContain("SUMMARY:Science fair\\; bring a model\\, a poster\\\\or both");
    expect(lines).toContain("DESCRIPTION:First line\\nSecond line");
    expect(lines).toContain("LOCATION:Gym\\; main hall");
  });
});

describe("line folding", () => {
  it("keeps every physical line at 75 octets or fewer", () => {
    const ics = buildIcs("Maple Grove K-8 School", [entry({ title: "A".repeat(300) })], "America/Los_Angeles", NOW);
    for (const physical of ics.split("\r\n")) {
      expect(octets(physical)).toBeLessThanOrEqual(75);
    }
    expect(ics).toContain("\r\n ");
  });

  it("never splits a multi-byte character", () => {
    const title = "科学展：项目日期与展板说明，请家长参加".repeat(6);
    const ics = buildIcs("Maple Grove K-8 School", [entry({ title })], "America/Los_Angeles", NOW);
    for (const physical of ics.split("\r\n")) {
      expect(octets(physical)).toBeLessThanOrEqual(75);
    }
    // The file is valid UTF-8 and unfolds back to the original line.
    expect(ics).not.toContain("�");
    const summary = unfold(ics).find((line) => line.startsWith("SUMMARY:"));
    expect(summary).toBe(`SUMMARY:${title}`);
  });

  it("folds the calendar name and keeps the continuation space", () => {
    const name = "Maple Grove K-8 School calendar for families and staff winter term 2026";
    const ics = buildIcs(name, [], "America/Los_Angeles", NOW);
    const physical = ics.split("\r\n");
    expect(octets(physical[5])).toBe(75);
    expect(physical[6].startsWith(" ")).toBe(true);
    expect(octets(physical[6])).toBeLessThanOrEqual(75);
    expect(unfold(ics)[5]).toBe(`X-WR-CALNAME:${name}`);
  });
});

describe("dates and times", () => {
  it("writes an all-day item with an exclusive next-day DTEND", () => {
    const ics = buildIcs(
      "Maple Grove K-8 School",
      [entry({ uid: "asg_1", title: "Fractions", startsAt: "2026-05-06", endsAt: null, allDay: true })],
      "America/Los_Angeles",
      NOW,
    );
    const lines = unfold(ics);
    expect(lines).toContain("DTSTART;VALUE=DATE:20260506");
    expect(lines).toContain("DTEND;VALUE=DATE:20260507");
    expect(lines).toContain("UID:asg_1@brightpath.local");
    expect(lines.some((line) => line.startsWith("DTSTART:"))).toBe(false);
  });

  it("converts a wall time to UTC", () => {
    const ics = buildIcs("c", [entry({ startsAt: "2026-06-15T15:30:00", endsAt: "2026-06-15T19:00:00" })], "America/Los_Angeles", NOW);
    const lines = unfold(ics);
    expect(lines).toContain("DTSTART:20260615T223000Z");
    expect(lines).toContain("DTEND:20260616T020000Z");
  });

  it("is right when the clock springs forward", () => {
    // 2026-03-08 02:30 does not exist in Los Angeles; it lands just after the gap.
    const ics = buildIcs("c", [entry({ startsAt: "2026-03-08T02:30:00", endsAt: null })], "America/Los_Angeles", NOW);
    expect(unfold(ics)).toContain("DTSTART:20260308T103000Z");
  });

  it("is right when the clock falls back", () => {
    // 2026-11-01 01:30 happens twice; the first, daylight-saving occurrence wins.
    const ics = buildIcs("c", [entry({ startsAt: "2026-11-01T01:30:00", endsAt: null })], "America/Los_Angeles", NOW);
    expect(unfold(ics)).toContain("DTSTART:20261101T083000Z");
  });

  it("converts in other zones too", () => {
    const ics = buildIcs("c", [entry({ startsAt: "2026-01-15T09:00:00", endsAt: null })], "Asia/Shanghai", NOW);
    expect(unfold(ics)).toContain("DTSTART:20260115T010000Z");
  });

  it("falls back to UTC for a zone it cannot use", () => {
    const ics = buildIcs("c", [entry({ startsAt: "2026-06-15T15:30:00", endsAt: "2026-06-15T19:00:00" })], "Not/AZone", NOW);
    const lines = unfold(ics);
    expect(lines).toContain("DTSTART:20260615T153000Z");
    expect(lines).toContain("DTEND:20260615T190000Z");
  });
});

describe("document shape", () => {
  it("uses CRLF everywhere and no bare line feed", () => {
    const ics = buildIcs("Maple Grove K-8 School", [entry({ title: "Winter concert" })], "America/Los_Angeles", NOW);
    expect(ics.endsWith("\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
    expect(ics.replace(/\r\n/g, "")).not.toContain("\r");
  });

  it("writes the header, one VEVENT per entry and the footer", () => {
    const ics = buildIcs(
      "Maple Grove K-8 School",
      [entry({ uid: "evt_1" }), entry({ uid: "evt_2", title: "Winter concert" })],
      "America/Los_Angeles",
      NOW,
    );
    const lines = unfold(ics);
    expect(lines.slice(0, 6)).toEqual([
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//BrightPath//K-12//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Maple Grove K-8 School",
    ]);
    expect(lines.filter((line) => line === "BEGIN:VEVENT")).toHaveLength(2);
    expect(lines.filter((line) => line === "END:VEVENT")).toHaveLength(2);
    expect(lines[lines.length - 1]).toBe("END:VCALENDAR");
    expect(lines).toContain("UID:evt_1@brightpath.local");
    expect(lines).toContain("UID:evt_2@brightpath.local");
    expect(lines).toContain("DTSTAMP:20260501T120000Z");
  });

  it("leaves out LOCATION and DESCRIPTION when they are not set", () => {
    const ics = buildIcs("c", [entry({ location: null, description: null })], "America/Los_Angeles", NOW);
    expect(ics).not.toContain("LOCATION");
    expect(ics).not.toContain("DESCRIPTION");
  });

  it("is deterministic for the same inputs", () => {
    const entries = [entry(), entry({ uid: "evt_2", allDay: true, startsAt: "2026-05-07", endsAt: null })];
    const first = buildIcs("Maple Grove K-8 School", entries, "America/Los_Angeles", NOW);
    const second = buildIcs("Maple Grove K-8 School", entries, "America/Los_Angeles", NOW);
    expect(first).toBe(second);
  });
});
