import { getDb, newId, nowIso } from "@/lib/db/connection";
import { currentFeatureName, storedFeatureNames } from "@/lib/ai/directory";
import { formatDate } from "@/lib/domain/dates";
import { getSchool } from "./school";
import { getSchoolSignals, type StudentSignals } from "./signals";
import { latestReviewByStudent, type ReviewView } from "./governance";
import type { RiskFactor } from "@/lib/domain/early-warning";
import type {
  AlertCategory,
  AlertSeverity,
  AlertStatus,
  Locale,
  RiskLevel,
  User,
} from "@/lib/types";

export class LeaderError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "LeaderError";
  }
}

export interface EarlyWarningRow {
  studentId: string;
  name: string;
  gradeLevel: number | null;
  level: RiskLevel;
  score: number;
  factors: RiskFactor[];
  suggestedTier: 1 | 2 | 3;
  attendanceRate: number;
  completionRate: number;
  averagePct: number | null;
  behaviorIncidents: number;
  intervention: { id: string; tier: number; goal: string; strategy: string; status: string } | null;
  /** What a person last decided about this flag, with the reason. */
  latestReview: ReviewView | null;
}

function activeIntervention(studentId: string): EarlyWarningRow["intervention"] {
  const row = getDb()
    .prepare(
      "SELECT id, tier, goal, strategy, status FROM interventions WHERE student_id = ? AND status != 'closed' ORDER BY updated_at DESC LIMIT 1",
    )
    .get(studentId) as { id: string; tier: number; goal: string; strategy: string; status: string } | undefined;
  // Database rows have a null prototype; copy into a plain object so the value
  // can be passed to a client component.
  return row ? { id: row.id, tier: row.tier, goal: row.goal, strategy: row.strategy, status: row.status } : null;
}

function toWarningRow(signal: StudentSignals, latestReview: ReviewView | null): EarlyWarningRow {
  return {
    studentId: signal.studentId,
    name: signal.name,
    gradeLevel: signal.gradeLevel,
    level: signal.risk.level,
    score: signal.risk.score,
    factors: signal.risk.factors,
    suggestedTier: signal.risk.suggestedTier,
    attendanceRate: signal.attendance.rate,
    completionRate: signal.completionRate,
    averagePct: signal.averagePct,
    behaviorIncidents: signal.behaviorIncidents,
    intervention: activeIntervention(signal.studentId),
    latestReview,
  };
}

/** Students on watch or concern, most urgent first. */
export function getEarlyWarning(schoolId: string): EarlyWarningRow[] {
  const order: Record<RiskLevel, number> = { concern: 0, watch: 1, on_track: 2 };
  const reviews = latestReviewByStudent(schoolId);
  return getSchoolSignals(schoolId)
    .map((signal) => toWarningRow(signal, reviews.get(signal.studentId) ?? null))
    .filter((row) => row.level !== "on_track")
    .sort((a, b) => order[a.level] - order[b.level] || b.score - a.score || a.name.localeCompare(b.name));
}

export interface InterventionInput {
  studentId: string;
  tier: number;
  goal: string;
  strategy: string;
}

/**
 * Create or update the support plan for a student. Only a person can do this;
 * the risk level never creates one on its own.
 */
export function saveIntervention(actor: User, input: InterventionInput): { id: string; updated: boolean } {
  if (actor.role !== "leader" && actor.role !== "teacher") {
    throw new LeaderError("forbidden", "Only an educator can create a support plan.");
  }
  if (![1, 2, 3].includes(input.tier)) throw new LeaderError("invalid", "Tier must be 1, 2 or 3.");
  if (!input.goal?.trim() || !input.strategy?.trim()) {
    throw new LeaderError("invalid", "A goal and a strategy are required.");
  }
  const db = getDb();
  const student = db
    .prepare("SELECT id FROM users WHERE id = ? AND role = 'student' AND school_id = ?")
    .get(input.studentId, actor.schoolId);
  if (!student) throw new LeaderError("not_found", "Student not found.");

  const existing = activeIntervention(input.studentId);
  if (existing) {
    db.prepare("UPDATE interventions SET tier = ?, goal = ?, strategy = ?, updated_at = ? WHERE id = ?").run(
      input.tier,
      input.goal.trim(),
      input.strategy.trim(),
      nowIso(),
      existing.id,
    );
    return { id: existing.id, updated: true };
  }
  const id = newId("int");
  db.prepare(
    "INSERT INTO interventions (id, student_id, tier, goal, strategy, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)",
  ).run(id, input.studentId, input.tier, input.goal.trim(), input.strategy.trim(), actor.id, nowIso(), nowIso());
  return { id, updated: false };
}

export function setInterventionStatus(
  actor: User,
  interventionId: string,
  status: "active" | "monitoring" | "closed",
): void {
  if (actor.role !== "leader" && actor.role !== "teacher") {
    throw new LeaderError("forbidden", "Only an educator can change a support plan.");
  }
  const result = getDb()
    .prepare(
      `UPDATE interventions SET status = ?, updated_at = ? WHERE id = ? AND student_id IN
       (SELECT id FROM users WHERE school_id = ?)`,
    )
    .run(status, nowIso(), interventionId, actor.schoolId);
  if (result.changes === 0) throw new LeaderError("not_found", "Support plan not found.");
}

/* ---------------------------------------------------------------- alerts */

export interface AlertView {
  id: string;
  studentId: string;
  studentName: string;
  gradeLevel: number | null;
  category: AlertCategory;
  severity: AlertSeverity;
  excerpt: string;
  status: AlertStatus;
  createdAt: string;
  handledBy: string | null;
  handledAt: string | null;
  notes: string | null;
}

export function listAlerts(schoolId: string, status?: AlertStatus): AlertView[] {
  const rows = getDb()
    .prepare(
      `SELECT al.*, u.name AS student_name, u.grade_level
       FROM safety_alerts al JOIN users u ON u.id = al.student_id
       WHERE al.school_id = ? ${status ? "AND al.status = ?" : ""}
       ORDER BY al.status = 'open' DESC, al.severity = 'high' DESC, al.created_at DESC LIMIT 100`,
    )
    .all(...(status ? [schoolId, status] : [schoolId])) as unknown as {
    id: string;
    student_id: string;
    student_name: string;
    grade_level: number | null;
    category: AlertCategory;
    severity: AlertSeverity;
    excerpt: string;
    status: AlertStatus;
    created_at: string;
    handled_by: string | null;
    handled_at: string | null;
    notes: string | null;
  }[];
  return rows.map((row) => ({
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    gradeLevel: row.grade_level,
    category: row.category,
    severity: row.severity,
    excerpt: row.excerpt,
    status: row.status,
    createdAt: row.created_at,
    handledBy: row.handled_by,
    handledAt: row.handled_at,
    notes: row.notes,
  }));
}

export function updateAlert(
  actor: User,
  alertId: string,
  action: "acknowledge" | "resolve",
  notes: string,
): AlertView {
  if (actor.role !== "leader") throw new LeaderError("forbidden", "Only the safeguarding lead can handle alerts.");
  const status: AlertStatus = action === "acknowledge" ? "acknowledged" : "resolved";
  const result = getDb()
    .prepare(
      "UPDATE safety_alerts SET status = ?, handled_by = ?, handled_at = ?, notes = ? WHERE id = ? AND school_id = ?",
    )
    .run(status, actor.id, nowIso(), notes.trim() || null, alertId, actor.schoolId);
  if (result.changes === 0) throw new LeaderError("not_found", "Alert not found.");
  return listAlerts(actor.schoolId).find((alert) => alert.id === alertId)!;
}

/* ----------------------------------------------------------------- audit */

export interface AuditView {
  id: string;
  actorName: string | null;
  actorRole: string | null;
  feature: string;
  provider: string;
  model: string | null;
  status: string;
  summary: string;
  flags: string[];
  createdAt: string;
}

export function listAuditLog(
  schoolId: string,
  filter: { feature?: string; status?: string; limit?: number } = {},
): AuditView[] {
  const clauses = ["a.school_id = ?"];
  const params: (string | number)[] = [schoolId];
  if (filter.feature) {
    // A row written under the name the feature had before is part of this feature's history.
    const names = storedFeatureNames(filter.feature);
    clauses.push(`a.feature IN (${names.map(() => "?").join(", ")})`);
    params.push(...names);
  }
  if (filter.status) {
    clauses.push("a.status = ?");
    params.push(filter.status);
  }
  params.push(Math.min(filter.limit ?? 100, 500));
  const rows = getDb()
    .prepare(
      `SELECT a.*, u.name AS actor_name FROM ai_audit_log a LEFT JOIN users u ON u.id = a.actor_id
       WHERE ${clauses.join(" AND ")} ORDER BY a.created_at DESC LIMIT ?`,
    )
    .all(...params) as unknown as {
    id: string;
    actor_name: string | null;
    actor_role: string | null;
    feature: string;
    provider: string;
    model: string | null;
    status: string;
    summary: string;
    flags_json: string;
    created_at: string;
  }[];
  return rows.map((row) => ({
    id: row.id,
    actorName: row.actor_name,
    actorRole: row.actor_role,
    feature: currentFeatureName(row.feature),
    provider: row.provider,
    model: row.model,
    status: row.status,
    summary: row.summary,
    flags: JSON.parse(row.flags_json) as string[],
    createdAt: row.created_at,
  }));
}

/* -------------------------------------------------------------- overview */

export interface EquityRow {
  group: string;
  students: number;
  attendanceRate: number;
  chronicAbsenceRate: number;
  concernRate: number;
  /** Students in the group whose latest early-warning review was "no action". */
  reviewedNoAction: number;
}

export interface GradeRow {
  grade: number;
  students: number;
  attendanceRate: number;
  chronicAbsenceRate: number;
}

export interface LeaderOverview {
  school: { id: string; name: string; policy: ReturnType<typeof getSchool>["policy"] };
  kpis: {
    studentCount: number;
    attendanceRate: number;
    chronicAbsenceRate: number;
    chronicallyAbsentCount: number;
    completionRate: number;
    onTrack: number;
    watch: number;
    concern: number;
    tutorSessions7d: number;
    tutorMinutes7d: number;
    studentsUsingTutor7d: number;
    solutionsShownRate: number;
    offloadAttemptsPerSession: number;
  };
  attendanceTrend: { weekEnding: string; label: string; rate: number }[];
  riskDistribution: { level: RiskLevel; count: number }[];
  equity: EquityRow[];
  grades: GradeRow[];
  aiUse: { feature: string; count: number }[];
  alerts: { open: number; highOpen: number; lowOpen: number; acknowledged: number };
  interventions: { active: number; studentsCovered: number };
  /** Students by what their latest early-warning review decided. */
  reviews: { noAction: number; actionTaken: number };
}

function rate(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

export function getLeaderOverview(schoolId: string): LeaderOverview {
  const db = getDb();
  const school = getSchool(schoolId);
  const signals = getSchoolSignals(schoolId);
  const totalDays = signals.reduce((sum, item) => sum + item.attendance.total, 0);
  const attendedDays = signals.reduce(
    (sum, item) => sum + item.attendance.present + item.attendance.late,
    0,
  );
  const assigned = signals.reduce((sum, item) => sum + item.assigned, 0);
  const submitted = signals.reduce((sum, item) => sum + item.submitted, 0);
  const chronicallyAbsent = signals.filter((item) => item.attendance.chronicallyAbsent).length;

  // Attendance trend: the last 8 weeks of 5 school days each.
  const trendRows = db
    .prepare(
      `SELECT date, SUM(CASE WHEN status IN ('present','late') THEN 1 ELSE 0 END) AS attended, COUNT(*) AS total
       FROM attendance GROUP BY date ORDER BY date DESC LIMIT 40`,
    )
    .all() as unknown as { date: string; attended: number; total: number }[];
  const weeks: LeaderOverview["attendanceTrend"] = [];
  for (let index = 0; index < trendRows.length; index += 5) {
    const chunk = trendRows.slice(index, index + 5);
    if (chunk.length === 0) continue;
    const attended = chunk.reduce((sum, row) => sum + row.attended, 0);
    const total = chunk.reduce((sum, row) => sum + row.total, 0);
    const weekEnding = chunk[0].date;
    weeks.push({
      weekEnding,
      label: formatDate(weekEnding, "en" as Locale).replace(/,?\s*\d{4}$/, ""),
      rate: rate(attended, total),
    });
  }
  weeks.reverse();

  // Equity: program groups from student_groups, plus all students.
  // student_groups has no school column of its own: the group is the school's through the student.
  const groupRows = db
    .prepare(
      `SELECT DISTINCT sg.group_name FROM student_groups sg JOIN users u ON u.id = sg.student_id
       WHERE u.school_id = ? ORDER BY sg.group_name`,
    )
    .all(schoolId) as unknown as { group_name: string }[];
  const byId = new Map(signals.map((signal) => [signal.studentId, signal]));
  // Group membership is counted here only so a leader can see whether "no
  // action" decisions fall unevenly. It is never an input to a flag or a decision.
  const latestReviews = latestReviewByStudent(schoolId);
  const reviewedNoAction = (students: StudentSignals[]): number =>
    students.filter((item) => latestReviews.get(item.studentId)?.decision === "no_action").length;
  const equity: EquityRow[] = [
    {
      group: "All students",
      students: signals.length,
      attendanceRate: rate(attendedDays, totalDays),
      chronicAbsenceRate: rate(chronicallyAbsent, signals.length),
      concernRate: rate(signals.filter((item) => item.risk.level === "concern").length, signals.length),
      reviewedNoAction: reviewedNoAction(signals),
    },
    ...groupRows.map((group) => {
      const members = db
        .prepare(
          `SELECT sg.student_id FROM student_groups sg JOIN users u ON u.id = sg.student_id
           WHERE sg.group_name = ? AND u.school_id = ?`,
        )
        .all(group.group_name, schoolId) as unknown as { student_id: string }[];
      const memberSignals = members.map((member) => byId.get(member.student_id)).filter(Boolean) as StudentSignals[];
      const days = memberSignals.reduce((sum, item) => sum + item.attendance.total, 0);
      const attended = memberSignals.reduce(
        (sum, item) => sum + item.attendance.present + item.attendance.late,
        0,
      );
      return {
        group: group.group_name,
        students: memberSignals.length,
        attendanceRate: rate(attended, days),
        chronicAbsenceRate: rate(
          memberSignals.filter((item) => item.attendance.chronicallyAbsent).length,
          memberSignals.length,
        ),
        concernRate: rate(
          memberSignals.filter((item) => item.risk.level === "concern").length,
          memberSignals.length,
        ),
        reviewedNoAction: reviewedNoAction(memberSignals),
      };
    }),
  ];

  const reviewDecisions = [...latestReviews.values()];
  const reviews = {
    noAction: reviewDecisions.filter((review) => review.decision === "no_action").length,
    actionTaken: reviewDecisions.filter((review) => review.decision === "action_taken").length,
  };

  const gradesMap = new Map<number, StudentSignals[]>();
  for (const signal of signals) {
    if (signal.gradeLevel === null) continue;
    gradesMap.set(signal.gradeLevel, [...(gradesMap.get(signal.gradeLevel) ?? []), signal]);
  }
  const grades: GradeRow[] = [...gradesMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([grade, items]) => {
      const days = items.reduce((sum, item) => sum + item.attendance.total, 0);
      const attended = items.reduce((sum, item) => sum + item.attendance.present + item.attendance.late, 0);
      return {
        grade,
        students: items.length,
        attendanceRate: rate(attended, days),
        chronicAbsenceRate: rate(
          items.filter((item) => item.attendance.chronicallyAbsent).length,
          items.length,
        ),
      };
    });

  // AI use over the last 30 days.
  const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const useRows = db
    .prepare(
      "SELECT feature, COUNT(*) AS n FROM ai_audit_log WHERE school_id = ? AND created_at >= ? GROUP BY feature ORDER BY n DESC",
    )
    .all(schoolId, since30) as unknown as { feature: string; n: number }[];

  const use = new Map<string, number>();
  for (const row of useRows) {
    const feature = currentFeatureName(row.feature);
    use.set(feature, (use.get(feature) ?? 0) + row.n);
  }

  const since7 = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const tutor = db
    .prepare(
      `SELECT COUNT(*) AS sessions, COUNT(DISTINCT student_id) AS students,
              COALESCE(SUM(duration_seconds), 0) AS seconds,
              COALESCE(SUM(solutions_shown), 0) AS solutions,
              COALESCE(SUM(offload_attempts), 0) AS offloads
       FROM tutor_sessions WHERE started_at >= ?`,
    )
    .get(since7) as { sessions: number; students: number; seconds: number; solutions: number; offloads: number };
  const sessionsWithSolution = db
    .prepare("SELECT COUNT(*) AS n FROM tutor_sessions WHERE started_at >= ? AND solutions_shown > 0")
    .get(since7) as { n: number };

  const alerts = db
    .prepare(
      `SELECT
         SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open,
         SUM(CASE WHEN status = 'open' AND severity = 'high' THEN 1 ELSE 0 END) AS high_open,
         SUM(CASE WHEN status = 'open' AND severity = 'low' THEN 1 ELSE 0 END) AS low_open,
         SUM(CASE WHEN status = 'acknowledged' THEN 1 ELSE 0 END) AS acknowledged
       FROM safety_alerts WHERE school_id = ?`,
    )
    .get(schoolId) as { open: number | null; high_open: number | null; low_open: number | null; acknowledged: number | null };

  const interventions = db
    .prepare(
      "SELECT COUNT(*) AS active, COUNT(DISTINCT student_id) AS students FROM interventions WHERE status != 'closed' AND student_id IN (SELECT id FROM users WHERE school_id = ?)",
    )
    .get(schoolId) as { active: number; students: number };

  return {
    school: { id: school.id, name: school.name, policy: school.policy },
    kpis: {
      studentCount: signals.length,
      attendanceRate: rate(attendedDays, totalDays),
      chronicAbsenceRate: rate(chronicallyAbsent, signals.length),
      chronicallyAbsentCount: chronicallyAbsent,
      completionRate: rate(submitted, assigned),
      onTrack: signals.filter((item) => item.risk.level === "on_track").length,
      watch: signals.filter((item) => item.risk.level === "watch").length,
      concern: signals.filter((item) => item.risk.level === "concern").length,
      tutorSessions7d: tutor.sessions,
      tutorMinutes7d: Math.round(tutor.seconds / 60),
      studentsUsingTutor7d: tutor.students,
      solutionsShownRate: rate(sessionsWithSolution.n, tutor.sessions),
      offloadAttemptsPerSession: rate(tutor.offloads, tutor.sessions),
    },
    attendanceTrend: weeks,
    riskDistribution: (["on_track", "watch", "concern"] as RiskLevel[]).map((level) => ({
      level,
      count: signals.filter((item) => item.risk.level === level).length,
    })),
    equity,
    grades,
    aiUse: [...use.entries()].map(([feature, count]) => ({ feature, count })).sort((a, b) => b.count - a.count || a.feature.localeCompare(b.feature)),
    alerts: {
      open: alerts.open ?? 0,
      highOpen: alerts.high_open ?? 0,
      lowOpen: alerts.low_open ?? 0,
      acknowledged: alerts.acknowledged ?? 0,
    },
    interventions: { active: interventions.active, studentsCovered: interventions.students },
    reviews,
  };
}
