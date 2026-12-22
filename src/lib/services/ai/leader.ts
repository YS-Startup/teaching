import { getDb } from "@/lib/db/connection";
import { draftSupportPlan, runFeature } from "@/lib/ai/feature-tools";
import { currentFeatureName } from "@/lib/ai/directory";
import { addDays, daysBetween, lastSchoolDays, todayInZone } from "@/lib/domain/dates";
import { averagePct } from "@/lib/domain/grades";
import { isLocale, type User } from "@/lib/types";
import { getEarlyWarning } from "../leader";
import { getSchoolSignals, getStudentSignals } from "../signals";
import { latestReviewByStudent, listApprovedTools } from "../governance";
import { getSchool } from "../school";
import { AiFeatureError, audited } from "./core";
import { firstNameOf } from "@/lib/domain/names";


/**
 * Draft the goal and strategy of a support plan from the factors behind an
 * early-warning flag. The factors describe what the data shows, not why. The
 * draft never creates a plan: an educator saves it, or writes their own.
 */
export async function draftSupportPlanFor(actor: User, studentId: string) {
  if (actor.role !== "leader" && actor.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only an educator can draft a support plan.");
  }
  const student = getDb()
    .prepare("SELECT id FROM users WHERE id = ? AND role = 'student' AND school_id = ?")
    .get(studentId, actor.schoolId);
  if (!student) throw new AiFeatureError("not_found", "Student not found.");
  const signals = getStudentSignals(studentId);
  if (!signals || signals.risk.factors.length === 0) {
    throw new AiFeatureError("invalid", "No factors are flagged for this student.");
  }
  const result = await draftSupportPlan({
    gradeLevel: signals.gradeLevel,
    factors: signals.risk.factors,
  });
  const output = audited(actor, "support_plan", result, signals.name);
  return { ...output, factors: signals.risk.factors, suggestedTier: signals.risk.suggestedTier };
}

/* ------------------------------------------------------------- shared */

const DAY_MS = 86_400_000;
/** Every count in this file covers the last 30 days unless it says otherwise. */
const PERIOD_DAYS = 30;

function requireLeader(actor: User, what: string): void {
  if (actor.role !== "leader") {
    throw new AiFeatureError("forbidden", `Only a school leader can ${what}.`);
  }
}

function sinceIso(days = PERIOD_DAYS): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

interface UsageCounts {
  sessions: number;
  minutes: number;
  students: number;
}

/** Study-partner use in the school's own spaces. */
function usageSince(schoolId: string, since: string): UsageCounts {
  const row = getDb()
    .prepare(
      `SELECT COUNT(*) AS sessions, COUNT(DISTINCT s.student_id) AS students, COALESCE(SUM(s.duration_seconds), 0) AS seconds
       FROM tutor_sessions s JOIN users u ON u.id = s.student_id
       WHERE u.school_id = ? AND s.started_at >= ?`,
    )
    .get(schoolId, since) as { sessions: number; students: number; seconds: number };
  return { sessions: count(row.sessions), minutes: Math.round(count(row.seconds) / 60), students: count(row.students) };
}

function usageByGrade(schoolId: string, since: string) {
  const rows = getDb()
    .prepare(
      `SELECT u.grade_level AS grade, COUNT(*) AS sessions, COUNT(DISTINCT s.student_id) AS students,
              COALESCE(SUM(s.duration_seconds), 0) AS seconds
       FROM tutor_sessions s JOIN users u ON u.id = s.student_id
       WHERE u.school_id = ? AND s.started_at >= ? AND u.grade_level IS NOT NULL
       GROUP BY u.grade_level ORDER BY u.grade_level`,
    )
    .all(schoolId, since) as unknown as { grade: number; sessions: number; students: number; seconds: number }[];
  return rows.map((row) => ({
    grade: row.grade,
    sessions: count(row.sessions),
    minutes: Math.round(count(row.seconds) / 60),
    students: count(row.students),
  }));
}

function aiActionCount(schoolId: string, since: string): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS n FROM ai_audit_log WHERE school_id = ? AND created_at >= ?")
    .get(schoolId, since) as { n: number };
  return count(row.n);
}

function alertCount(schoolId: string, since: string): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS n FROM safety_alerts WHERE school_id = ? AND created_at >= ?")
    .get(schoolId, since) as { n: number };
  return count(row.n);
}

/** A student of the leader's own school, or a 404 that says nothing about anyone else. */
function ownStudent(actor: User, studentId: string): { id: string; name: string; grade_level: number | null; locale: string } {
  const student = getDb()
    .prepare("SELECT id, name, grade_level, locale FROM users WHERE id = ? AND role = 'student' AND school_id = ?")
    .get(studentId, actor.schoolId) as
    | { id: string; name: string; grade_level: number | null; locale: string }
    | undefined;
  if (!student) throw new AiFeatureError("not_found", "Student not found.");
  return student;
}

function firstName(name: string): string {
  return firstNameOf(name);
}

/* ------------------------------------------------------- 42. ew_briefing */

/**
 * A briefing for the weekly early-warning meeting, from counts only. No
 * student name, no alert excerpt and no cause reaches the provider.
 */
export async function draftEwBriefing(actor: User) {
  requireLeader(actor, "draft an early-warning briefing");
  const signals = getSchoolSignals(actor.schoolId);
  const flagged = getEarlyWarning(actor.schoolId);

  const factorCounts = new Map<string, number>();
  for (const row of flagged) {
    for (const factor of row.factors) {
      factorCounts.set(factor.label, (factorCounts.get(factor.label) ?? 0) + 1);
    }
  }

  const grades = new Map<number, { students: number; watch: number; concern: number }>();
  for (const signal of signals) {
    if (signal.gradeLevel === null) continue;
    const entry = grades.get(signal.gradeLevel) ?? { students: 0, watch: 0, concern: 0 };
    entry.students += 1;
    if (signal.risk.level === "watch") entry.watch += 1;
    if (signal.risk.level === "concern") entry.concern += 1;
    grades.set(signal.gradeLevel, entry);
  }

  const reviewed = flagged.filter((row) => row.latestReview !== null).length;
  const result = await runFeature("ew_briefing", {
    students: signals.length,
    byLevel: (["on_track", "watch", "concern"] as const).map((level) => ({
      level,
      count: signals.filter((signal) => signal.risk.level === level).length,
    })),
    byFactor: [...factorCounts.entries()].map(([factor, total]) => ({ factor, count: total })),
    withActivePlan: flagged.filter((row) => row.intervention !== null).length,
    reviewed,
    notReviewed: flagged.length - reviewed,
    byGrade: [...grades.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([grade, entry]) => ({ grade, ...entry })),
  });
  return audited(actor, "ew_briefing", result, `Early-warning briefing: ${flagged.length} of ${signals.length} flagged`);
}

/* --------------------------------------------------- 43. equity_questions */

const GROUP_LABELS: Record<string, string> = {
  ELL: "English learners",
  FRPL: "Free or reduced-price meals",
  SPED: "Special education",
};

/**
 * The questions a team should ask about differences between program groups.
 * Group membership is counted here only to compare rates; it is never an
 * input to a flag, and nothing in the draft judges a group or states a cause.
 */
export async function draftEquityQuestions(actor: User) {
  requireLeader(actor, "draft equity review questions");
  const db = getDb();
  const signals = getSchoolSignals(actor.schoolId);
  const reviews = latestReviewByStudent(actor.schoolId);

  const groupOf = (members: typeof signals) => {
    const flagged = members.filter((signal) => signal.risk.level !== "on_track");
    const reviewedNoAction = flagged.filter((signal) => reviews.get(signal.studentId)?.decision === "no_action").length;
    return {
      students: members.length,
      flagged: flagged.length,
      chronicAbsenceRate: members.length ? members.filter((signal) => signal.attendance.chronicallyAbsent).length / members.length : 0,
      watchOrConcernRate: members.length ? flagged.length / members.length : 0,
      reviewedNoAction,
      flaggedReviewedNoActionRate: flagged.length ? reviewedNoAction / flagged.length : 0,
    };
  };

  // student_groups has no school column of its own: the group is the school's through the student.
  const groupNames = db
    .prepare(
      `SELECT DISTINCT sg.group_name FROM student_groups sg JOIN users u ON u.id = sg.student_id
       WHERE u.school_id = ? ORDER BY sg.group_name`,
    )
    .all(actor.schoolId) as unknown as { group_name: string }[];
  const byId = new Map(signals.map((signal) => [signal.studentId, signal]));

  const groups = [
    { group: "All students", ...groupOf(signals) },
    ...groupNames.map((row) => {
      const members = db
        .prepare(
          `SELECT sg.student_id FROM student_groups sg JOIN users u ON u.id = sg.student_id
           WHERE sg.group_name = ? AND u.school_id = ?`,
        )
        .all(row.group_name, actor.schoolId) as unknown as { student_id: string }[];
      const memberSignals = members
        .map((member) => byId.get(member.student_id))
        .filter((signal): signal is (typeof signals)[number] => Boolean(signal));
      return { group: GROUP_LABELS[row.group_name] ?? row.group_name, ...groupOf(memberSignals) };
    }),
  ];

  const result = await runFeature("equity_questions", { groups });
  return audited(actor, "equity_questions", result, `Equity questions: ${groups.length} groups`);
}

/* ----------------------------------------------------- 44. ai_use_report */

/** A one-page report for the board, from usage, audit and alert counts. */
export async function draftAiUseReport(actor: User) {
  requireLeader(actor, "draft the AI use report");
  const db = getDb();
  const school = getSchool(actor.schoolId);
  const since = sinceIso();
  const usage = usageSince(actor.schoolId, since);

  const actionRows = db
    .prepare(
      "SELECT feature, status, COUNT(*) AS n FROM ai_audit_log WHERE school_id = ? AND created_at >= ? GROUP BY feature, status",
    )
    .all(actor.schoolId, since) as unknown as { feature: string; status: string; n: number }[];
  const actions = new Map<string, { feature: string; count: number; ok: number; fallback: number }>();
  for (const row of actionRows) {
    const feature = currentFeatureName(row.feature);
    const entry = actions.get(feature) ?? { feature, count: 0, ok: 0, fallback: 0 };
    entry.count += count(row.n);
    if (row.status === "ok") entry.ok += count(row.n);
    if (row.status === "fallback") entry.fallback += count(row.n);
    actions.set(feature, entry);
  }

  const alertRows = db
    .prepare(
      "SELECT category, severity, COUNT(*) AS n FROM safety_alerts WHERE school_id = ? AND created_at >= ? GROUP BY category, severity ORDER BY n DESC",
    )
    .all(actor.schoolId, since) as unknown as { category: string; severity: string; n: number }[];

  const result = await runFeature("ai_use_report", {
    periodDays: PERIOD_DAYS,
    sessions: usage.sessions,
    minutes: usage.minutes,
    students: usage.students,
    byGrade: usageByGrade(actor.schoolId, since),
    actions: [...actions.values()].sort((a, b) => b.count - a.count),
    alerts: alertRows.map((row) => ({ category: row.category, severity: row.severity, count: count(row.n) })),
    policy: {
      aiEnabled: school.policy.aiEnabled,
      tutorGrades: school.policy.tutorEnabledGrades,
      sessionLimitMinutes: school.policy.defaultSessionLimitMinutes,
      retentionDays: school.policy.retentionDays,
      hasApprovedStatement: school.policy.approvedStatement.trim() !== "",
    },
    approvedTools: listApprovedTools(actor.schoolId).filter((tool) => tool.status === "approved").length,
  });
  return { ...audited(actor, "ai_use_report", result, `AI use report: ${PERIOD_DAYS} days`), schoolName: school.name };
}

/* ---------------------------------------------------- 45. staff_briefing */

/** A five-minute briefing for staff on one topic. */
export async function draftStaffBriefing(actor: User, input: { topic: string }) {
  requireLeader(actor, "draft a staff briefing");
  const topic = input.topic.trim();
  if (topic.length < 3) throw new AiFeatureError("invalid", "Choose or write a topic of at least 3 characters.");
  const school = getSchool(actor.schoolId);
  const since = sinceIso();
  const usage = usageSince(actor.schoolId, since);

  const result = await runFeature("staff_briefing", {
    topic: topic.slice(0, 200),
    policy: {
      aiEnabled: school.policy.aiEnabled,
      tutorGrades: school.policy.tutorEnabledGrades,
      sessionLimitMinutes: school.policy.defaultSessionLimitMinutes,
      retentionDays: school.policy.retentionDays,
      approvedStatement: school.policy.approvedStatement.slice(0, 1000),
    },
    usage: {
      sessions: usage.sessions,
      minutes: usage.minutes,
      students: usage.students,
      aiActions: aiActionCount(actor.schoolId, since),
      alerts: alertCount(actor.schoolId, since),
    },
  });
  return audited(actor, "staff_briefing", result, topic.slice(0, 120));
}

/* ----------------------------------------------------- 46. safety_patterns */

/**
 * Patterns in 30 days of safety alerts, for the safeguarding team. Only counts
 * are sent: no excerpt, no student name and no note a person wrote.
 */
export async function draftSafetyPatterns(actor: User) {
  requireLeader(actor, "draft safety patterns");
  const db = getDb();
  const since = sinceIso();

  const rows = db
    .prepare(
      `SELECT al.category, al.severity, al.status, u.grade_level
       FROM safety_alerts al JOIN users u ON u.id = al.student_id
       WHERE al.school_id = ? AND al.created_at >= ?`,
    )
    .all(actor.schoolId, since) as unknown as {
    category: string;
    severity: string;
    status: string;
    grade_level: number | null;
  }[];

  const tally = (key: (row: (typeof rows)[number]) => string | null) => {
    const map = new Map<string, number>();
    for (const row of rows) {
      const value = key(row);
      if (value === null) continue;
      map.set(value, (map.get(value) ?? 0) + 1);
    }
    return [...map.entries()].map(([label, total]) => ({ label, count: total }));
  };

  const spaceRows = db
    .prepare(
      `SELECT ts.title AS space, COUNT(*) AS n
       FROM safety_alerts al JOIN tutor_sessions s ON s.id = al.session_id JOIN tutor_spaces ts ON ts.id = s.space_id
       WHERE al.school_id = ? AND al.created_at >= ? GROUP BY ts.title ORDER BY n DESC`,
    )
    .all(actor.schoolId, since) as unknown as { space: string; n: number }[];

  // An alert is overdue when it was raised before the previous school day began.
  // Today is the school's, not the server's: a server in another zone can be a day ahead.
  const [previousSchoolDay] = lastSchoolDays(2, todayInZone(getSchool(actor.schoolId).timezone));
  const overdue = db
    .prepare(
      "SELECT COUNT(*) AS n FROM safety_alerts WHERE school_id = ? AND status = 'open' AND severity = 'high' AND created_at < ?",
    )
    .get(actor.schoolId, `${previousSchoolDay}T00:00:00.000Z`) as { n: number };

  const result = await runFeature("safety_patterns", {
    periodDays: PERIOD_DAYS,
    total: rows.length,
    byCategory: tally((row) => row.category),
    bySeverity: tally((row) => row.severity),
    byStatus: tally((row) => row.status),
    byGrade: tally((row) => (row.grade_level === null ? null : String(row.grade_level))).map((row) => ({
      grade: Number(row.label),
      count: row.count,
    })),
    bySpace: spaceRows.map((row) => ({ label: row.space, count: count(row.n) })),
    highOpenOverOneDay: count(overdue.n),
  });
  return audited(actor, "safety_patterns", result, `Safety patterns: ${rows.length} alerts in ${PERIOD_DAYS} days`);
}

/* ------------------------------------------------ 47. attendance_outreach */

const ATTENDANCE_FACTORS = new Set(["chronic_absence", "consecutive_absences", "attendance_declining"]);

/**
 * An outreach plan and a first message for a student flagged for attendance.
 * The plan sends nothing: a person decides who contacts the family and what is
 * sent. No risk level, behaviour incident or score is sent to the provider.
 */
export async function draftAttendanceOutreach(actor: User, input: { studentId: string }) {
  requireLeader(actor, "draft an attendance outreach plan");
  const db = getDb();
  const student = ownStudent(actor, input.studentId);
  const signals = getStudentSignals(student.id);
  if (!signals) throw new AiFeatureError("not_found", "Student not found.");
  if (!signals.risk.factors.some((factor) => ATTENDANCE_FACTORS.has(factor.id))) {
    throw new AiFeatureError("invalid", "This student is not flagged for attendance.");
  }

  const today = todayInZone(getSchool(actor.schoolId).timezone);
  const rows = db
    .prepare("SELECT status FROM attendance WHERE student_id = ? AND date >= ? AND date <= ?")
    .all(student.id, addDays(today, -PERIOD_DAYS), today) as unknown as { status: string }[];
  if (rows.length === 0) {
    throw new AiFeatureError("invalid", "There is no attendance record for the last 30 days.");
  }
  const total = rows.length;
  const daysLate = rows.filter((row) => row.status === "late").length;
  const excusedDays = rows.filter((row) => row.status === "excused").length;
  const daysAbsent = rows.filter((row) => row.status === "absent" || row.status === "excused").length;
  const attended = rows.filter((row) => row.status === "present" || row.status === "late").length;

  const guardian = db
    .prepare(
      `SELECT u.id, u.name, u.locale FROM guardian_links g JOIN users u ON u.id = g.parent_id
       WHERE g.student_id = ? AND u.school_id = ? ORDER BY g.is_primary DESC, u.name LIMIT 1`,
    )
    .get(student.id, actor.schoolId) as { id: string; name: string; locale: string } | undefined;

  const messaged = db
    .prepare(
      `SELECT COUNT(*) AS n FROM messages m JOIN users s ON s.id = m.sender_id
       WHERE m.student_id = ? AND m.created_at >= ? AND s.school_id = ? AND s.role IN ('teacher','leader')`,
    )
    .get(student.id, sinceIso(), actor.schoolId) as { n: number };

  const familyLocale = guardian && isLocale(guardian.locale) ? guardian.locale : isLocale(student.locale) ? student.locale : "en";

  const result = await runFeature("attendance_outreach", {
    gradeLevel: student.grade_level ?? 0,
    attendanceRate: attended / total,
    daysAbsent,
    excusedDays,
    daysLate,
    schoolMessagedFamily: count(messaged.n) > 0,
    parentFirstName: guardian ? firstName(guardian.name) : "",
    childFirstName: firstName(student.name),
    leaderName: actor.name,
    language: familyLocale,
  });
  const output = audited(actor, "attendance_outreach", result, student.name);
  return { ...output, familyContact: Boolean(guardian) };
}

/* -------------------------------------------------- 48. intervention_review */

interface WindowFacts {
  attendanceRate: number | null;
  completionRate: number | null;
  averagePct: number | null;
  schoolDays: number;
}

/** The record in one window of days, [from, to). */
function windowFacts(studentId: string, from: string, to: string): WindowFacts {
  const db = getDb();
  const attendance = db
    .prepare("SELECT status FROM attendance WHERE student_id = ? AND date >= ? AND date < ?")
    .all(studentId, from, to) as unknown as { status: string }[];
  const work = db
    .prepare(
      `SELECT s.status, s.score, s.max_score FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       WHERE s.student_id = ? AND a.status = 'published' AND a.due_date >= ? AND a.due_date < ?`,
    )
    .all(studentId, from, to) as unknown as { status: string; score: number | null; max_score: number | null }[];

  const attended = attendance.filter((row) => row.status === "present" || row.status === "late").length;
  const submitted = work.filter((row) => row.status !== "assigned").length;
  return {
    attendanceRate: attendance.length > 0 ? attended / attendance.length : null,
    completionRate: work.length > 0 ? submitted / work.length : null,
    averagePct: averagePct(
      work
        .filter((row) => row.score !== null && row.max_score !== null)
        .map((row) => ({ score: row.score as number, maxScore: row.max_score as number })),
    ),
    schoolDays: attendance.length,
  };
}

/**
 * A draft review of whether a support plan is working, from the record before
 * and after it started. It never changes the plan and never records a
 * decision: an educator does that.
 */
export async function draftInterventionReview(actor: User, input: { studentId: string }) {
  requireLeader(actor, "draft a support plan review");
  const db = getDb();
  const student = ownStudent(actor, input.studentId);
  const plan = db
    .prepare(
      "SELECT tier, goal, strategy, created_at FROM interventions WHERE student_id = ? AND status != 'closed' ORDER BY updated_at DESC LIMIT 1",
    )
    .get(student.id) as { tier: number; goal: string; strategy: string; created_at: string } | undefined;
  if (!plan) throw new AiFeatureError("not_found", "No support plan for this student.");

  const startedOn = plan.created_at.slice(0, 10);
  const today = todayInZone(getSchool(actor.schoolId).timezone);
  const tomorrow = addDays(today, 1);
  // Both windows are 30 days, so the two sides of the comparison are the same length.
  const afterTo = addDays(startedOn, PERIOD_DAYS) < tomorrow ? addDays(startedOn, PERIOD_DAYS) : tomorrow;

  const result = await runFeature("intervention_review", {
    tier: plan.tier,
    goal: plan.goal.slice(0, 500),
    strategy: plan.strategy.slice(0, 500),
    startedOn,
    before: windowFacts(student.id, addDays(startedOn, -PERIOD_DAYS), startedOn),
    after: windowFacts(student.id, startedOn, afterTo),
  });
  const output = audited(actor, "intervention_review", result, student.name);
  return { ...output, daysSinceStart: Math.max(0, daysBetween(startedOn, today)) };
}

/* ------------------------------------------------- 49. tool_family_summary */

/**
 * The family-facing wording of a tool the leader is adding to the inventory.
 * The draft fills the form; nothing is saved until the leader saves it.
 */
export async function draftToolFamilySummary(
  actor: User,
  input: { name: string; purpose: string; dataShared: string },
) {
  requireLeader(actor, "draft the family wording of a tool");
  const name = input.name.trim();
  const purpose = input.purpose.trim();
  if (name.length < 2) throw new AiFeatureError("invalid", "Write the tool's name first.");
  if (purpose.length < 10) {
    throw new AiFeatureError("invalid", "Write what the tool is for, in at least 10 characters.");
  }
  const result = await runFeature("tool_family_summary", {
    name: name.slice(0, 120),
    purpose: purpose.slice(0, 500),
    dataShared: input.dataShared.trim().slice(0, 500),
  });
  return audited(actor, "tool_family_summary", result, name.slice(0, 120));
}

/* ---------------------------------------------------- 50. policy_statement */

/**
 * The approved-use statement in plain language, with what a family would still
 * not know from it. Nothing is saved until the leader saves the policy.
 */
export async function draftPolicyStatement(actor: User, input: { statement?: string }) {
  requireLeader(actor, "draft the approved-use statement");
  const school = getSchool(actor.schoolId);
  const statement = (input.statement ?? "").trim() || school.policy.approvedStatement.trim();
  if (!statement) {
    throw new AiFeatureError("invalid", "There is no approved-use statement to rewrite yet.");
  }
  const result = await runFeature("policy_statement", {
    statement: statement.slice(0, 2000),
    policy: {
      aiEnabled: school.policy.aiEnabled,
      tutorGrades: school.policy.tutorEnabledGrades,
      sessionLimitMinutes: school.policy.defaultSessionLimitMinutes,
      retentionDays: school.policy.retentionDays,
      hasSafeguardingContact:
        school.policy.safeguardingLeadName.trim() !== "" && school.policy.safeguardingLeadEmail.trim() !== "",
    },
  });
  return audited(actor, "policy_statement", result, "Approved-use statement");
}
