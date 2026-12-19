import type { RiskLevel } from "@/lib/types";
import type { AttendanceSummary } from "./attendance";

export interface StudentSignals {
  attendance: AttendanceSummary;
  /** Share of assigned work that was submitted, 0..1. */
  completionRate: number;
  /** Mean score as a share, or null when nothing is graded yet. */
  averagePct: number | null;
  scoreTrend: "improving" | "steady" | "declining";
  /** Behaviour incidents recorded this term. */
  behaviorIncidents: number;
}

export interface RiskFactor {
  id: string;
  label: string;
  detail: string;
  weight: number;
}

export interface RiskAssessment {
  level: RiskLevel;
  /** Sum of the factor weights. Transparent, not a probability. */
  score: number;
  factors: RiskFactor[];
  /** MTSS tier a team might start from. A person decides. */
  suggestedTier: 1 | 2 | 3;
}

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/**
 * Rule-based early warning. Every flag is a rule a person can read and argue
 * with; no demographic attribute is an input. The result is an input to an
 * educator's decision, never a decision.
 */
export function assessRisk(signals: StudentSignals): RiskAssessment {
  const factors: RiskFactor[] = [];
  const { attendance } = signals;

  if (attendance.chronicallyAbsent) {
    factors.push({
      id: "chronic_absence",
      label: "Chronic absence",
      detail: `Missed ${pct(attendance.missedRate)} of school days, above the 10% threshold.`,
      weight: 3,
    });
  }
  if (attendance.consecutiveAbsences >= 3) {
    factors.push({
      id: "consecutive_absences",
      label: "Consecutive absences",
      detail: `${attendance.consecutiveAbsences} missed days in a row.`,
      weight: 2,
    });
  }
  if (attendance.trend === "declining" && attendance.recentRate <= 0.85) {
    factors.push({
      id: "attendance_declining",
      label: "Attendance falling",
      detail: `Recent attendance is ${pct(attendance.recentRate)} and lower than before.`,
      weight: 1,
    });
  }
  if (signals.completionRate < 0.6) {
    factors.push({
      id: "low_completion",
      label: "Work not turned in",
      detail: `${pct(signals.completionRate)} of assigned work submitted.`,
      weight: 3,
    });
  } else if (signals.completionRate < 0.8) {
    factors.push({
      id: "completion_watch",
      label: "Some work missing",
      detail: `${pct(signals.completionRate)} of assigned work submitted.`,
      weight: 1,
    });
  }
  if (signals.averagePct !== null) {
    if (signals.averagePct < 0.6) {
      factors.push({
        id: "low_scores",
        label: "Low scores",
        detail: `Average score ${pct(signals.averagePct)}.`,
        weight: 2,
      });
    } else if (signals.averagePct < 0.7) {
      factors.push({
        id: "scores_watch",
        label: "Scores below 70%",
        detail: `Average score ${pct(signals.averagePct)}.`,
        weight: 1,
      });
    }
  }
  if (signals.scoreTrend === "declining") {
    factors.push({
      id: "scores_declining",
      label: "Scores falling",
      detail: "Recent scores are lower than earlier scores.",
      weight: 1,
    });
  }
  if (signals.behaviorIncidents >= 3) {
    factors.push({
      id: "behavior_cluster",
      label: "Behaviour incidents",
      detail: `${signals.behaviorIncidents} incidents recorded this term.`,
      weight: 2,
    });
  } else if (signals.behaviorIncidents >= 1) {
    factors.push({
      id: "behavior_watch",
      label: "Behaviour incident",
      detail: `${signals.behaviorIncidents} incident${signals.behaviorIncidents === 1 ? "" : "s"} recorded this term.`,
      weight: 1,
    });
  }

  const score = factors.reduce((sum, factor) => sum + factor.weight, 0);
  const hasChronic = attendance.chronicallyAbsent;
  const hasLowCompletion = signals.completionRate < 0.6;

  let level: RiskLevel;
  // "On track" means nothing was flagged. One factor is enough for "watch".
  if (score >= 4 || (hasChronic && hasLowCompletion)) level = "concern";
  else if (score >= 1) level = "watch";
  else level = "on_track";

  const suggestedTier = level === "concern" ? 3 : level === "watch" ? 2 : 1;
  return { level, score, factors, suggestedTier };
}
