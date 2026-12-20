import { getDb, newId, nowIso } from "@/lib/db/connection";
import { addDays, isIsoDate, todayISO } from "@/lib/domain/dates";
import type { AttendanceRecord, AttendanceSummary } from "@/lib/domain/attendance";
import { listFamilyAnnouncements, listEvents, type AnnouncementView, type EventView } from "./announcements";
import { listFormsForParent } from "./forms";
import { getStudentSignals } from "./signals";
import { getConsent } from "./tutor";
import type { DictKey } from "@/lib/i18n/translate";
import { requiresConsent, type AttendanceStatus, type FeedbackStatus, type SubmissionStatus, type User } from "@/lib/types";

export class ParentError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ParentError";
  }
}

export function listChildren(parentId: string): { id: string; name: string; gradeLevel: number | null }[] {
  const rows = getDb()
    .prepare(
      `SELECT u.id, u.name, u.grade_level FROM users u
       JOIN guardian_links g ON g.student_id = u.id WHERE g.parent_id = ? ORDER BY u.grade_level DESC, u.name`,
    )
    .all(parentId) as unknown as { id: string; name: string; grade_level: number | null }[];
  return rows.map((row) => ({ id: row.id, name: row.name, gradeLevel: row.grade_level }));
}

function isLinked(parentId: string, studentId: string): boolean {
  return Boolean(
    getDb()
      .prepare("SELECT 1 AS ok FROM guardian_links WHERE parent_id = ? AND student_id = ?")
      .get(parentId, studentId),
  );
}

export interface ChildSummary {
  id: string;
  name: string;
  gradeLevel: number | null;
  attendanceRate: number;
  chronicallyAbsent: boolean;
  consecutiveAbsences: number;
  dueSoon: number;
  missing: number;
  latestFeedback: { title: string; comment: string; gradedAt: string } | null;
  tutorMinutes7d: number;
  consent: "granted" | "revoked" | "none";
}

export interface PendingAction {
  id: string;
  kind: "message" | "form" | "absence" | "consent";
  href: string;
  labelKey: DictKey;
  vars?: Record<string, string | number>;
  /** An ISO date the page formats in the language it is rendering, for labels that carry one. */
  date?: string;
}

export interface ParentOverview {
  parent: { id: string; name: string; locale: string };
  children: ChildSummary[];
  announcements: AnnouncementView[];
  events: EventView[];
  unreadMessages: number;
  pendingAbsenceReports: number;
  /** Everything this family is waiting to do, each item a link to where it is done. */
  pendingActions: PendingAction[];
}

export function getParentOverview(parent: User): ParentOverview {
  const db = getDb();
  const today = todayISO();
  const soon = addDays(today, 7);
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();

  const children: ChildSummary[] = listChildren(parent.id).map((child) => {
    const signals = getStudentSignals(child.id);
    const due = db
      .prepare(
        `SELECT
           SUM(CASE WHEN s.status = 'assigned' AND a.due_date <= ? THEN 1 ELSE 0 END) AS due_soon,
           SUM(CASE WHEN s.status = 'assigned' AND a.due_date < ? THEN 1 ELSE 0 END) AS missing
         FROM submissions s JOIN assignments a ON a.id = s.assignment_id
         WHERE s.student_id = ? AND a.status = 'published'`,
      )
      .get(soon, today, child.id) as { due_soon: number | null; missing: number | null };
    const feedback = db
      .prepare(
        `SELECT a.title, s.feedback, s.graded_at FROM submissions s JOIN assignments a ON a.id = s.assignment_id
         WHERE s.student_id = ? AND s.feedback_status = 'approved' AND s.feedback IS NOT NULL
         ORDER BY s.graded_at DESC LIMIT 1`,
      )
      .get(child.id) as { title: string; feedback: string; graded_at: string } | undefined;
    const tutor = db
      .prepare("SELECT COALESCE(SUM(duration_seconds), 0) AS seconds FROM tutor_sessions WHERE student_id = ? AND started_at >= ?")
      .get(child.id, since) as { seconds: number };

    return {
      id: child.id,
      name: child.name,
      gradeLevel: child.gradeLevel,
      attendanceRate: signals?.attendance.rate ?? 1,
      chronicallyAbsent: signals?.attendance.chronicallyAbsent ?? false,
      consecutiveAbsences: signals?.attendance.consecutiveAbsences ?? 0,
      dueSoon: due.due_soon ?? 0,
      missing: due.missing ?? 0,
      latestFeedback: feedback
        ? { title: feedback.title, comment: feedback.feedback, gradedAt: feedback.graded_at }
        : null,
      tutorMinutes7d: Math.round(tutor.seconds / 60),
      consent: getConsent(child.id),
    };
  });

  const unread = db
    .prepare("SELECT COUNT(*) AS n FROM messages WHERE recipient_id = ? AND read_at IS NULL")
    .get(parent.id) as { n: number };
  const pending = db
    .prepare(
      `SELECT COUNT(*) AS n FROM absence_reports ar JOIN guardian_links g ON g.student_id = ar.student_id
       WHERE g.parent_id = ? AND ar.status = 'pending'`,
    )
    .get(parent.id) as { n: number };

  return {
    parent: { id: parent.id, name: parent.name, locale: parent.locale },
    children,
    announcements: listFamilyAnnouncements(parent.schoolId, 5),
    events: listEvents(parent.schoolId, 5),
    unreadMessages: unread.n,
    pendingAbsenceReports: pending.n,
    pendingActions: pendingActionsFor(parent, children),
  };
}

/**
 * What this family is waiting to do: forms to sign, a consent decision still
 * to be made, absence reports the office has not confirmed, and unread
 * messages. Nothing here is a judgement about a child; it is a to-do list.
 */
function pendingActionsFor(parent: User, children: ChildSummary[]): PendingAction[] {
  const db = getDb();
  const actions: PendingAction[] = [];

  for (const entry of listFormsForParent(parent)) {
    if (entry.responded) continue;
    actions.push({
      id: `form_${entry.formId}_${entry.studentId}`,
      kind: "form",
      href: `/parent/forms/${entry.formId}?studentId=${entry.studentId}`,
      labelKey: "pending.form",
      vars: { title: entry.title, child: entry.studentName },
    });
  }

  for (const child of children) {
    if (requiresConsent(child.gradeLevel) && child.consent === "none") {
      actions.push({
        id: `consent_${child.id}`,
        kind: "consent",
        href: `/parent/children/${child.id}`,
        labelKey: "pending.consent",
        vars: { child: child.name },
      });
    }
  }

  const absences = db
    .prepare(
      `SELECT ar.id, ar.date, ar.student_id, u.name AS student_name
       FROM absence_reports ar
       JOIN guardian_links g ON g.student_id = ar.student_id
       JOIN users u ON u.id = ar.student_id
       WHERE g.parent_id = ? AND ar.status = 'pending' ORDER BY ar.date DESC`,
    )
    .all(parent.id) as unknown as { id: string; date: string; student_id: string; student_name: string }[];
  for (const report of absences) {
    actions.push({
      id: `absence_${report.id}`,
      kind: "absence",
      href: `/parent/children/${report.student_id}`,
      labelKey: "pending.absence",
      vars: { child: report.student_name },
      date: report.date,
    });
  }

  // Unread messages are one item, however many there are, so the list stays short.
  const unread = db
    .prepare("SELECT COUNT(*) AS n FROM messages WHERE recipient_id = ? AND read_at IS NULL")
    .get(parent.id) as { n: number };
  if (unread.n > 0) {
    actions.push({
      id: "messages",
      kind: "message",
      href: "/parent/messages",
      labelKey: "pending.messages",
      vars: { count: unread.n },
    });
  }

  return actions;
}

export interface ChildDetail {
  child: { id: string; name: string; gradeLevel: number | null };
  attendance: { summary: AttendanceSummary; recent: AttendanceRecord[] };
  assignments: {
    id: string;
    title: string;
    subject: string;
    dueDate: string;
    status: SubmissionStatus;
    score: number | null;
    maxScore: number | null;
    feedback: string | null;
    feedbackStatus: FeedbackStatus;
    /** The child's own statement of where and how AI was used. */
    aiUseNote: string | null;
  }[];
  tutor: {
    minutes7d: number;
    offloadAttempts7d: number;
    solutionsShown7d: number;
    sessions: {
      id: string;
      spaceTitle: string;
      topic: string;
      startedAt: string;
      status: string;
      messageCount: number;
      durationSeconds: number;
      offloadAttempts: number;
      solutionsShown: number;
    }[];
  };
  interventions: { id: string; tier: number; goal: string; strategy: string; status: string }[];
  consent: "granted" | "revoked" | "none";
  absenceReports: { id: string; date: string; reason: string; status: string }[];
}

export function getChildDetail(parentId: string, studentId: string): ChildDetail | null {
  if (!isLinked(parentId, studentId)) return null;
  const db = getDb();
  const child = db
    .prepare("SELECT id, name, grade_level FROM users WHERE id = ? AND role = 'student'")
    .get(studentId) as { id: string; name: string; grade_level: number | null } | undefined;
  if (!child) return null;

  const signals = getStudentSignals(studentId);
  const recent = db
    .prepare("SELECT date, status FROM attendance WHERE student_id = ? ORDER BY date DESC LIMIT 20")
    .all(studentId) as unknown as { date: string; status: AttendanceStatus }[];
  const assignments = db
    .prepare(
      `SELECT a.id, a.title, a.subject, a.due_date, s.status, s.score, s.max_score, s.feedback, s.feedback_status, s.ai_use_note
       FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       WHERE s.student_id = ? AND a.status = 'published' ORDER BY a.due_date DESC`,
    )
    .all(studentId) as unknown as {
    id: string;
    title: string;
    subject: string;
    due_date: string;
    status: SubmissionStatus;
    score: number | null;
    max_score: number | null;
    feedback: string | null;
    feedback_status: FeedbackStatus;
    ai_use_note: string | null;
  }[];
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const stats = db
    .prepare(
      "SELECT COALESCE(SUM(duration_seconds), 0) AS seconds, COALESCE(SUM(offload_attempts), 0) AS offloads, COALESCE(SUM(solutions_shown), 0) AS solutions FROM tutor_sessions WHERE student_id = ? AND started_at >= ?",
    )
    .get(studentId, since) as { seconds: number; offloads: number; solutions: number };
  const sessions = db
    .prepare(
      `SELECT ts.id, s.title, s.topic, ts.started_at, ts.status, ts.message_count, ts.duration_seconds, ts.offload_attempts, ts.solutions_shown
       FROM tutor_sessions ts JOIN tutor_spaces s ON s.id = ts.space_id
       WHERE ts.student_id = ? ORDER BY ts.started_at DESC LIMIT 10`,
    )
    .all(studentId) as unknown as {
    id: string;
    title: string;
    topic: string;
    started_at: string;
    status: string;
    message_count: number;
    duration_seconds: number;
    offload_attempts: number;
    solutions_shown: number;
  }[];
  const interventions = db
    .prepare("SELECT id, tier, goal, strategy, status FROM interventions WHERE student_id = ? ORDER BY updated_at DESC")
    .all(studentId) as unknown as { id: string; tier: number; goal: string; strategy: string; status: string }[];
  const reports = db
    .prepare("SELECT id, date, reason, status FROM absence_reports WHERE student_id = ? ORDER BY date DESC LIMIT 10")
    .all(studentId) as unknown as { id: string; date: string; reason: string; status: string }[];

  return {
    child: { id: child.id, name: child.name, gradeLevel: child.grade_level },
    attendance: { summary: signals?.attendance ?? emptyAttendance(), recent: recent.reverse() },
    assignments: assignments.map((row) => ({
      id: row.id,
      title: row.title,
      subject: row.subject,
      dueDate: row.due_date,
      status: row.status,
      score: row.score,
      maxScore: row.max_score,
      // Families see only what the teacher approved.
      feedback: row.feedback_status === "approved" ? row.feedback : null,
      feedbackStatus: row.feedback_status,
      aiUseNote: row.ai_use_note,
    })),
    tutor: {
      minutes7d: Math.round(stats.seconds / 60),
      offloadAttempts7d: stats.offloads,
      solutionsShown7d: stats.solutions,
      sessions: sessions.map((row) => ({
        id: row.id,
        spaceTitle: row.title,
        topic: row.topic,
        startedAt: row.started_at,
        status: row.status,
        messageCount: row.message_count,
        durationSeconds: row.duration_seconds,
        offloadAttempts: row.offload_attempts,
        solutionsShown: row.solutions_shown,
      })),
    },
    interventions: interventions.map((row) => ({
      id: row.id,
      tier: row.tier,
      goal: row.goal,
      strategy: row.strategy,
      status: row.status,
    })),
    consent: getConsent(studentId),
    absenceReports: reports,
  };
}

function emptyAttendance(): AttendanceSummary {
  return {
    total: 0,
    present: 0,
    late: 0,
    absent: 0,
    excused: 0,
    rate: 1,
    missedRate: 0,
    chronicallyAbsent: false,
    consecutiveAbsences: 0,
    recentRate: 1,
    trend: "steady",
  };
}

export function reportAbsence(parent: User, studentId: string, date: string, reason: string): { id: string } {
  if (!isLinked(parent.id, studentId)) throw new ParentError("forbidden", "This child is not linked to your account.");
  if (!isIsoDate(date)) throw new ParentError("invalid", "Enter a date.");
  if (!reason?.trim()) throw new ParentError("invalid", "Enter a short reason.");
  const id = newId("abs");
  getDb()
    .prepare(
      "INSERT INTO absence_reports (id, student_id, date, reason, reported_by, status, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)",
    )
    .run(id, studentId, date, reason.trim().slice(0, 500), parent.id, nowIso());
  return { id };
}

export function setConsent(
  parent: User,
  studentId: string,
  granted: boolean,
): { status: "granted" | "revoked" } {
  if (!isLinked(parent.id, studentId)) throw new ParentError("forbidden", "This child is not linked to your account.");
  const status = granted ? "granted" : "revoked";
  getDb()
    .prepare(
      `INSERT INTO consents (student_id, scope, status, updated_by, updated_at) VALUES (?, 'ai_tutor', ?, ?, ?)
       ON CONFLICT (student_id, scope) DO UPDATE SET status = excluded.status, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
    )
    .run(studentId, status, parent.id, nowIso());
  return { status };
}
