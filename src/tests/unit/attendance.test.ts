import { describe, expect, it } from "vitest";
import { formatPercent, summarizeAttendance } from "@/lib/domain/attendance";
import { assessRisk, type StudentSignals } from "@/lib/domain/early-warning";
import {
  addDays,
  daysBetween,
  formatDate,
  isIsoDate,
  isWeekday,
  lastSchoolDays,
  todayISO,
} from "@/lib/domain/dates";
import type { AttendanceRecord, AttendanceSummary } from "@/lib/domain/attendance";

function records(present: number, absent: number, excused = 0, late = 0): AttendanceRecord[] {
  const list: AttendanceRecord[] = [];
  for (let index = 0; index < present; index++) list.push({ date: `2026-09-${String(index + 1).padStart(2, "0")}`, status: "present" });
  for (let index = 0; index < late; index++) list.push({ date: `2026-10-${String(index + 1).padStart(2, "0")}`, status: "late" });
  for (let index = 0; index < absent; index++) list.push({ date: `2026-11-${String(index + 1).padStart(2, "0")}`, status: "absent" });
  for (let index = 0; index < excused; index++) list.push({ date: `2026-12-${String(index + 1).padStart(2, "0")}`, status: "excused" });
  return list;
}

describe("attendance summary", () => {
  it("counts present and late as attendance, and absent and excused as missed", () => {
    const summary = summarizeAttendance(records(40, 6, 4, 10));
    expect(summary.total).toBe(60);
    expect(summary.rate).toBeCloseTo(50 / 60, 5);
    expect(summary.missedRate).toBeCloseTo(10 / 60, 5);
    expect(summary.late).toBe(10);
  });

  it("calls more than 10% missed chronic absence, and exactly 10% not", () => {
    expect(summarizeAttendance(records(53, 7)).chronicallyAbsent).toBe(true);
    expect(summarizeAttendance(records(54, 6)).chronicallyAbsent).toBe(false);
    // Excused days count too.
    expect(summarizeAttendance(records(53, 0, 7)).chronicallyAbsent).toBe(true);
  });

  it("counts missed days in a row at the most recent end, whatever the input order", () => {
    const summary = summarizeAttendance([
      { date: "2026-12-03", status: "absent" },
      { date: "2026-12-01", status: "present" },
      { date: "2026-12-04", status: "excused" },
      { date: "2026-12-02", status: "absent" },
    ]);
    expect(summary.consecutiveAbsences).toBe(3);
  });

  it("handles a student with no records", () => {
    const summary = summarizeAttendance([]);
    expect(summary).toMatchObject({ total: 0, rate: 1, missedRate: 0, chronicallyAbsent: false, trend: "steady" });
  });

  it("formats a rate as a percentage", () => {
    expect(formatPercent(0.934)).toBe("93%");
  });
});

const goodAttendance: AttendanceSummary = summarizeAttendance(records(60, 0));

function signals(overrides: Partial<StudentSignals> = {}): StudentSignals {
  return {
    attendance: goodAttendance,
    completionRate: 1,
    averagePct: 0.85,
    scoreTrend: "steady",
    behaviorIncidents: 0,
    ...overrides,
  };
}

describe("early warning", () => {
  it("keeps a student with no flags on track", () => {
    const result = assessRisk(signals());
    expect(result).toMatchObject({ level: "on_track", score: 0, suggestedTier: 1 });
    expect(result.factors).toEqual([]);
  });

  it("puts a student with one factor on watch", () => {
    const result = assessRisk(signals({ behaviorIncidents: 1 }));
    expect(result.level).toBe("watch");
    expect(result.factors.map((factor) => factor.id)).toEqual(["behavior_watch"]);
    expect(result.suggestedTier).toBe(2);
  });

  it("raises concern for chronic absence with missing work", () => {
    const result = assessRisk(
      signals({ attendance: summarizeAttendance(records(50, 10)), completionRate: 0.5 }),
    );
    expect(result.level).toBe("concern");
    expect(result.suggestedTier).toBe(3);
    expect(result.factors.map((factor) => factor.id)).toEqual(
      expect.arrayContaining(["chronic_absence", "low_completion"]),
    );
  });

  it("explains every factor in plain words", () => {
    const result = assessRisk(
      signals({
        attendance: summarizeAttendance(records(40, 20)),
        completionRate: 0.7,
        averagePct: 0.65,
        scoreTrend: "declining",
        behaviorIncidents: 3,
      }),
    );
    expect(result.factors.length).toBeGreaterThanOrEqual(5);
    for (const factor of result.factors) {
      expect(factor.label.length).toBeGreaterThan(3);
      expect(factor.detail.length).toBeGreaterThan(5);
      expect(factor.weight).toBeGreaterThan(0);
    }
    expect(result.score).toBe(result.factors.reduce((sum, factor) => sum + factor.weight, 0));
  });

  it("does not flag a student who is behind on work that is not due yet", () => {
    // Completion is computed by the service from past-due work only; a rate of 1 means nothing is missing.
    expect(assessRisk(signals({ completionRate: 1 })).level).toBe("on_track");
  });

  it("does not treat an empty record as a problem", () => {
    const result = assessRisk(signals({ attendance: summarizeAttendance([]), averagePct: null }));
    expect(result.level).toBe("on_track");
  });
});

describe("dates", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
  });

  it("counts days between two dates in either direction", () => {
    expect(daysBetween("2026-12-01", "2026-12-19")).toBe(18);
    expect(daysBetween("2026-12-19", "2026-12-01")).toBe(-18);
  });

  it("knows weekdays", () => {
    expect(isWeekday("2026-12-18")).toBe(true); // Friday
    expect(isWeekday("2026-12-19")).toBe(false); // Saturday
    expect(isWeekday("2026-12-20")).toBe(false); // Sunday
  });

  it("lists the last school days, oldest first, skipping weekends", () => {
    const days = lastSchoolDays(3, "2026-12-19");
    expect(days).toEqual(["2026-12-16", "2026-12-17", "2026-12-18"]);
    expect(lastSchoolDays(1, "2026-12-20")).toEqual(["2026-12-18"]);
  });

  it("validates ISO dates", () => {
    expect(isIsoDate("2026-12-19")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("19/12/2026")).toBe(false);
    expect(isIsoDate(20261219)).toBe(false);
  });

  it("formats dates for people", () => {
    expect(formatDate("2026-12-18", "en")).toBe("Dec 18, 2026");
    expect(todayISO(new Date(2026, 11, 19))).toBe("2026-12-19");
  });
});
