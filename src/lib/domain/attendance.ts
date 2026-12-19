import type { AttendanceStatus } from "@/lib/types";

export interface AttendanceRecord {
  date: string;
  status: AttendanceStatus;
}

export interface AttendanceSummary {
  total: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  /** Share of days the student was at school (present or late), 0..1. */
  rate: number;
  /** Share of days missed for any reason, 0..1. */
  missedRate: number;
  /** More than 10% of school days missed for any reason. */
  chronicallyAbsent: boolean;
  /** Missed days at the most recent end of the record. */
  consecutiveAbsences: number;
  /** Attendance rate over the last 10 recorded days, 0..1. */
  recentRate: number;
  trend: "improving" | "steady" | "declining";
}

const MISSED: AttendanceStatus[] = ["absent", "excused"];

function rateOf(records: AttendanceRecord[]): number {
  if (records.length === 0) return 1;
  const attended = records.filter((r) => r.status === "present" || r.status === "late").length;
  return attended / records.length;
}

/**
 * Summarise a student's attendance. Records may arrive in any order; they are
 * sorted by date so the "recent" window and the consecutive-absence count are stable.
 */
export function summarizeAttendance(records: AttendanceRecord[]): AttendanceSummary {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const total = sorted.length;
  const count = (status: AttendanceStatus) => sorted.filter((r) => r.status === status).length;
  const present = count("present");
  const late = count("late");
  const absent = count("absent");
  const excused = count("excused");
  const rate = total === 0 ? 1 : (present + late) / total;
  const missedRate = total === 0 ? 0 : (absent + excused) / total;

  let consecutiveAbsences = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (MISSED.includes(sorted[i].status)) consecutiveAbsences++;
    else break;
  }

  const recent = sorted.slice(-10);
  const prior = sorted.slice(-20, -10);
  const recentRate = rateOf(recent);
  const priorRate = prior.length > 0 ? rateOf(prior) : recentRate;
  const delta = recentRate - priorRate;
  const trend = delta >= 0.05 ? "improving" : delta <= -0.05 ? "declining" : "steady";

  return {
    total,
    present,
    late,
    absent,
    excused,
    rate,
    missedRate,
    chronicallyAbsent: missedRate > 0.1,
    consecutiveAbsences,
    recentRate,
    trend,
  };
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}
