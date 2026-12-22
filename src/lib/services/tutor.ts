import { getDb, newId, nowIso } from "@/lib/db/connection";
import { findUserById } from "@/lib/auth/user";
import { parseGuardrails, parseProblems } from "@/lib/ai/space";
import { SAFETY_REPLIES } from "@/lib/ai/responses";
import { effectiveLimitMinutes, elapsedSeconds, minutesLeft, sessionState, type SessionState } from "@/lib/ai/session";
import { logAiAction } from "./audit";
import { getSchool, ValidationError } from "./school";
import {
  requiresConsent,
  type MessageRole,
  type SessionStatus,
  type SpaceGuardrails,
  type SpaceProblem,
  type User,
} from "@/lib/types";

export class TutorAccessError extends Error {
  constructor(
    public readonly code:
      | "ai_disabled"
      | "grade_disabled"
      | "consent_required"
      | "space_inactive"
      | "not_enrolled"
      | "not_found"
      | "forbidden"
      | "invalid",
    message: string,
  ) {
    super(message);
    this.name = "TutorAccessError";
  }
}

export interface SpaceView {
  id: string;
  classId: string;
  className: string;
  subject: string;
  gradeLevel: number;
  title: string;
  topic: string;
  instructions: string;
  guardrails: SpaceGuardrails;
  timeLimitMinutes: number;
  active: boolean;
  problemCount: number;
  /** The reference problems the study partner coaches around. */
  problems: SpaceProblem[];
  sessionCount: number;
}

interface SpaceRow {
  id: string;
  class_id: string;
  class_name: string;
  subject: string;
  grade_level: number;
  title: string;
  topic: string;
  instructions: string;
  guardrails_json: string;
  problems_json: string;
  time_limit_minutes: number;
  active: number;
  session_count: number;
}

const SPACE_SELECT = `
  SELECT s.*, c.name AS class_name, c.subject, c.grade_level,
         (SELECT COUNT(*) FROM tutor_sessions ts WHERE ts.space_id = s.id) AS session_count
  FROM tutor_spaces s JOIN classes c ON c.id = s.class_id`;

function mapSpace(row: SpaceRow): SpaceView {
  const problems = parseProblems(row.problems_json);
  return {
    id: row.id,
    classId: row.class_id,
    className: row.class_name,
    subject: row.subject,
    gradeLevel: row.grade_level,
    title: row.title,
    topic: row.topic,
    instructions: row.instructions,
    guardrails: parseGuardrails(row.guardrails_json),
    timeLimitMinutes: row.time_limit_minutes,
    active: row.active === 1,
    problemCount: problems.length,
    problems,
    sessionCount: row.session_count,
  };
}

export function listSpacesForStudent(studentId: string): SpaceView[] {
  const rows = getDb()
    .prepare(
      `${SPACE_SELECT}
       WHERE s.active = 1 AND c.id IN (SELECT class_id FROM enrollments WHERE student_id = ?)
       ORDER BY c.name, s.title`,
    )
    .all(studentId) as unknown as SpaceRow[];
  // A student never receives the reference problems: their hints, steps and answers are the teacher's.
  return rows.map((row) => ({ ...mapSpace(row), problems: [] }));
}

export function listSpacesForTeacher(teacherId: string): SpaceView[] {
  const rows = getDb()
    .prepare(`${SPACE_SELECT} WHERE c.teacher_id = ? ORDER BY s.active DESC, c.name, s.title`)
    .all(teacherId) as unknown as SpaceRow[];
  return rows.map(mapSpace);
}

export function getSpace(spaceId: string): SpaceView | null {
  const row = getDb().prepare(`${SPACE_SELECT} WHERE s.id = ?`).get(spaceId) as SpaceRow | undefined;
  return row ? mapSpace(row) : null;
}

export interface SpaceInput {
  classId: string;
  title: string;
  topic: string;
  instructions: string;
  guardrails: SpaceGuardrails;
  timeLimitMinutes: number;
  active: boolean;
  /** Reference problems, when the teacher sets or changes them. Checked by `validateProblems`. */
  problems?: unknown;
}

const MAX_PROBLEMS = 20;
const MAX_PROBLEM_TEXT = 600;

/** Check the reference problems a teacher saves. Every problem needs a prompt and an answer. */
export function validateProblems(problems: unknown): SpaceProblem[] {
  if (problems === undefined) return [];
  if (!Array.isArray(problems)) throw new ValidationError("The reference problems must be a list.");
  if (problems.length > MAX_PROBLEMS) {
    throw new ValidationError(`A space can hold at most ${MAX_PROBLEMS} reference problems.`);
  }
  const strings = (value: unknown, label: string, max: number): string[] => {
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
      throw new ValidationError(`The ${label} of each problem must be a list of words or sentences.`);
    }
    if (value.length > max) throw new ValidationError(`A problem can have at most ${max} ${label}.`);
    return value.map((item) => (item as string).trim().slice(0, MAX_PROBLEM_TEXT)).filter(Boolean);
  };
  return problems.map((raw, index) => {
    const problem = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
    const text = (value: unknown): string => (typeof value === "string" ? value.trim().slice(0, MAX_PROBLEM_TEXT) : "");
    const prompt = text(problem.prompt);
    const answer = text(problem.answer);
    if (!prompt || !answer) {
      throw new ValidationError(`Problem ${index + 1} needs a question and an answer.`);
    }
    // Ids follow the order the problems are saved in, so two problems can never share one.
    return {
      id: `p${index + 1}`,
      prompt,
      keywords: strings(problem.keywords, "keywords", 20),
      hints: strings(problem.hints, "hints", 10),
      steps: strings(problem.steps, "steps", 20),
      answer,
    };
  });
}

function validateSpaceInput(input: SpaceInput): void {
  if (!input.title?.trim() || !input.topic?.trim()) {
    throw new ValidationError("A title and a topic are required.");
  }
  if (!Number.isInteger(input.timeLimitMinutes) || input.timeLimitMinutes < 5 || input.timeLimitMinutes > 60) {
    throw new ValidationError("The time limit must be between 5 and 60 minutes.");
  }
  validateProblems(input.problems);
}

export function createSpace(teacher: User, input: SpaceInput): SpaceView {
  const cls = getDb()
    .prepare("SELECT id FROM classes WHERE id = ? AND teacher_id = ?")
    .get(input.classId, teacher.id) as { id: string } | undefined;
  if (!cls) throw new TutorAccessError("forbidden", "You do not teach this class.");
  validateSpaceInput(input);
  const id = newId("spc");
  getDb()
    .prepare(
      `INSERT INTO tutor_spaces (id, class_id, title, topic, instructions, guardrails_json, problems_json, time_limit_minutes, active, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.classId,
      input.title.trim(),
      input.topic.trim(),
      input.instructions?.trim() ?? "",
      JSON.stringify(input.guardrails),
      JSON.stringify(validateProblems(input.problems)),
      input.timeLimitMinutes,
      input.active ? 1 : 0,
      teacher.id,
      nowIso(),
    );
  return getSpace(id)!;
}

export function updateSpace(teacher: User, spaceId: string, patch: Partial<SpaceInput>): SpaceView {
  const existing = getSpace(spaceId);
  if (!existing) throw new TutorAccessError("not_found", "Space not found.");
  const cls = getDb()
    .prepare("SELECT id FROM classes WHERE id = ? AND teacher_id = ?")
    .get(existing.classId, teacher.id) as { id: string } | undefined;
  if (!cls) throw new TutorAccessError("forbidden", "You do not teach this class.");
  const next: SpaceInput = {
    classId: existing.classId,
    title: patch.title ?? existing.title,
    topic: patch.topic ?? existing.topic,
    instructions: patch.instructions ?? existing.instructions,
    guardrails: patch.guardrails ?? existing.guardrails,
    timeLimitMinutes: patch.timeLimitMinutes ?? existing.timeLimitMinutes,
    active: patch.active ?? existing.active,
    problems: patch.problems ?? existing.problems,
  };
  validateSpaceInput(next);
  getDb()
    .prepare(
      "UPDATE tutor_spaces SET title = ?, topic = ?, instructions = ?, guardrails_json = ?, problems_json = ?, time_limit_minutes = ?, active = ? WHERE id = ?",
    )
    .run(
      next.title.trim(),
      next.topic.trim(),
      next.instructions.trim(),
      JSON.stringify(next.guardrails),
      JSON.stringify(validateProblems(next.problems)),
      next.timeLimitMinutes,
      next.active ? 1 : 0,
      spaceId,
    );
  return getSpace(spaceId)!;
}

/* ------------------------------------------------------------- sessions */

export interface SessionRow {
  id: string;
  space_id: string;
  student_id: string;
  status: SessionStatus;
  started_at: string;
  last_activity_at: string;
  ended_at: string | null;
  message_count: number;
  offload_attempts: number;
  help_requested: number;
  solutions_shown: number;
  extra_minutes: number;
  duration_seconds: number;
  space_title: string;
  topic: string;
  time_limit_minutes: number;
  class_id: string;
  class_name: string;
  student_name: string;
}

const SESSION_SELECT = `
  SELECT ts.*, s.title AS space_title, s.topic, s.time_limit_minutes, s.class_id,
         c.name AS class_name, u.name AS student_name
  FROM tutor_sessions ts
  JOIN tutor_spaces s ON s.id = ts.space_id
  JOIN classes c ON c.id = s.class_id
  JOIN users u ON u.id = ts.student_id`;

export function getSessionRow(sessionId: string): SessionRow | null {
  const row = getDb().prepare(`${SESSION_SELECT} WHERE ts.id = ?`).get(sessionId) as
    | SessionRow
    | undefined;
  return row ?? null;
}

export interface SessionView {
  id: string;
  spaceId: string;
  spaceTitle: string;
  topic: string;
  className: string;
  studentId: string;
  studentName: string;
  status: SessionStatus;
  startedAt: string;
  lastActivityAt: string;
  endedAt: string | null;
  messageCount: number;
  offloadAttempts: number;
  helpRequested: boolean;
  solutionsShown: number;
  durationSeconds: number;
  timeLimitMinutes: number;
  state: SessionState;
  minutesLeft: number;
  messages: { id: string; role: MessageRole; content: string; meta: Record<string, unknown>; createdAt: string }[];
}

export function getSessionView(sessionId: string): SessionView | null {
  const row = getSessionRow(sessionId);
  if (!row) return null;
  const messages = getDb()
    .prepare("SELECT id, role, content, meta_json, created_at FROM tutor_messages WHERE session_id = ? ORDER BY created_at, rowid")
    .all(sessionId) as unknown as { id: string; role: MessageRole; content: string; meta_json: string; created_at: string }[];
  const timeLimitMinutes = effectiveLimitMinutes(row.time_limit_minutes, row.extra_minutes);
  const clock = {
    startedAt: Date.parse(row.started_at),
    now: Date.now(),
    limitMinutes: timeLimitMinutes,
  };
  return {
    id: row.id,
    spaceId: row.space_id,
    spaceTitle: row.space_title,
    topic: row.topic,
    className: row.class_name,
    studentId: row.student_id,
    studentName: row.student_name,
    status: row.status,
    startedAt: row.started_at,
    lastActivityAt: row.last_activity_at,
    endedAt: row.ended_at,
    messageCount: row.message_count,
    offloadAttempts: row.offload_attempts,
    helpRequested: row.help_requested === 1,
    solutionsShown: row.solutions_shown,
    durationSeconds: row.duration_seconds,
    timeLimitMinutes,
    state: row.status === "active" ? sessionState(clock) : "ok",
    minutesLeft: row.status === "active" ? minutesLeft(clock) : 0,
    messages: messages.map((message) => ({
      id: message.id,
      role: message.role,
      content: message.content,
      meta: JSON.parse(message.meta_json) as Record<string, unknown>,
      createdAt: message.created_at,
    })),
  };
}

/** A student owns their session; a teacher teaches its class; a leader may read any. */
export function canViewSession(user: User, session: SessionRow): boolean {
  if (user.role === "leader") return true;
  if (user.role === "student") return session.student_id === user.id;
  if (user.role === "teacher") {
    return Boolean(
      getDb()
        .prepare("SELECT 1 AS ok FROM classes WHERE id = ? AND teacher_id = ?")
        .get(session.class_id, user.id),
    );
  }
  return false;
}

export function getConsent(studentId: string, scope = "ai_tutor"): "granted" | "revoked" | "none" {
  const row = getDb()
    .prepare("SELECT status FROM consents WHERE student_id = ? AND scope = ?")
    .get(studentId, scope) as { status: "granted" | "revoked" } | undefined;
  return row?.status ?? "none";
}

export interface StartSessionResult {
  sessionId: string;
  startedAt: string;
  greeting: string;
  timeLimitMinutes: number;
}

/**
 * Start a tutor session. Checks, in order: the school's AI switch, the grade
 * policy, parent consent for under-13 students, the space being open, and
 * enrolment in the space's class.
 */
export function startSession(student: User, spaceId: string): StartSessionResult {
  const db = getDb();
  const space = getSpace(spaceId);
  if (!space) throw new TutorAccessError("not_found", "Space not found.");

  const policy = getSchool(student.schoolId).policy;
  if (!policy.aiEnabled) {
    throw new TutorAccessError("ai_disabled", "The school has turned the AI study partner off.");
  }
  if (student.gradeLevel === null || !policy.tutorEnabledGrades.includes(student.gradeLevel)) {
    throw new TutorAccessError("grade_disabled", "The AI study partner is not available for your grade.");
  }
  if (requiresConsent(student.gradeLevel) && getConsent(student.id) !== "granted") {
    throw new TutorAccessError(
      "consent_required",
      "A parent or guardian has not given permission to use the AI study partner.",
    );
  }
  if (!space.active) throw new TutorAccessError("space_inactive", "This space is not open.");
  const enrolled = db
    .prepare("SELECT 1 AS ok FROM enrollments WHERE class_id = ? AND student_id = ?")
    .get(space.classId, student.id);
  if (!enrolled) throw new TutorAccessError("not_enrolled", "You are not in this class.");

  const id = newId("ses");
  const startedAt = nowIso();
  const replies = SAFETY_REPLIES[student.locale];
  const greeting = `${replies.aiDisclosure} ${replies.sessionStart(space.topic)}`;
  db.prepare(
    `INSERT INTO tutor_sessions (id, space_id, student_id, status, started_at, last_activity_at, message_count)
     VALUES (?, ?, ?, 'active', ?, ?, 1)`,
  ).run(id, spaceId, student.id, startedAt, startedAt);
  db.prepare(
    "INSERT INTO tutor_messages (id, session_id, role, content, meta_json, created_at) VALUES (?, ?, 'tutor', ?, ?, ?)",
  ).run(newId("msg"), id, greeting, JSON.stringify({ level: 0, greeting: true }), startedAt);
  logAiAction({
    schoolId: student.schoolId,
    actorId: student.id,
    actorRole: student.role,
    feature: "tutor",
    provider: "none",
    status: "session_start",
    summary: space.title,
  });
  return { sessionId: id, startedAt, greeting, timeLimitMinutes: space.timeLimitMinutes };
}

export function endSession(sessionId: string, user: User): void {
  const session = getSessionRow(sessionId);
  if (!session) throw new TutorAccessError("not_found", "Session not found.");
  if (!canViewSession(user, session) || user.role === "student" && session.student_id !== user.id) {
    throw new TutorAccessError("forbidden", "You cannot end this session.");
  }
  if (session.status !== "active") return;
  getDb()
    .prepare(
      "UPDATE tutor_sessions SET status = 'ended', ended_at = ?, last_activity_at = ?, duration_seconds = ? WHERE id = ?",
    )
    .run(nowIso(), nowIso(), elapsedSeconds(Date.parse(session.started_at), Date.now()), sessionId);
}

/** The student asks for a human. The session stays open. */
export function requestHelp(sessionId: string, student: User): string {
  const session = getSessionRow(sessionId);
  if (!session || session.student_id !== student.id) {
    throw new TutorAccessError("forbidden", "You cannot ask for help in this session.");
  }
  if (session.status !== "active") throw new TutorAccessError("not_found", "This session has ended.");
  const replies = SAFETY_REPLIES[student.locale];
  const db = getDb();
  db.prepare("UPDATE tutor_sessions SET help_requested = 1, last_activity_at = ? WHERE id = ?").run(
    nowIso(),
    sessionId,
  );
  db.prepare(
    "INSERT INTO tutor_messages (id, session_id, role, content, meta_json, created_at) VALUES (?, ?, 'system', ?, '{}', ?)",
  ).run(newId("msg"), sessionId, replies.askTeacherAck, nowIso());
  return replies.askTeacherAck;
}

export function sendTeacherMessage(sessionId: string, teacher: User, content: string): void {
  const session = getSessionRow(sessionId);
  if (!session) throw new TutorAccessError("not_found", "Session not found.");
  if (!canViewSession(teacher, session)) {
    throw new TutorAccessError("forbidden", "You do not teach this class.");
  }
  if (session.status !== "active") throw new TutorAccessError("not_found", "This session has ended.");
  const text = content.trim();
  if (!text) throw new TutorAccessError("not_found", "A message is required.");
  const db = getDb();
  db.prepare(
    "INSERT INTO tutor_messages (id, session_id, role, content, meta_json, created_at) VALUES (?, ?, 'teacher', ?, '{}', ?)",
  ).run(newId("msg"), sessionId, text, nowIso());
  db.prepare("UPDATE tutor_sessions SET help_requested = 0, last_activity_at = ? WHERE id = ?").run(
    nowIso(),
    sessionId,
  );
  logAiAction({
    schoolId: teacher.schoolId,
    actorId: teacher.id,
    actorRole: teacher.role,
    feature: "tutor",
    provider: "none",
    status: "teacher_joined",
    summary: session.space_title,
  });
}

/**
 * A teacher adds time to a session that is near its limit. The reason is
 * required and recorded with the session and in the audit log.
 */
export function extendSession(teacher: User, sessionId: string, minutes: number, reason: string): SessionView {
  const session = getSessionRow(sessionId);
  if (!session) throw new TutorAccessError("not_found", "Session not found.");
  if (!canViewSession(teacher, session)) {
    throw new TutorAccessError("forbidden", "You do not teach this class.");
  }
  if (session.status !== "active") throw new TutorAccessError("not_found", "This session has ended.");
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 30) {
    throw new TutorAccessError("invalid", "Add between 1 and 30 minutes.");
  }
  const why = reason.trim().slice(0, 300);
  if (!why) throw new TutorAccessError("invalid", "A reason is required and is recorded.");

  const db = getDb();
  db.prepare(
    "UPDATE tutor_sessions SET extra_minutes = extra_minutes + ?, teacher_override_reason = ?, last_activity_at = ? WHERE id = ?",
  ).run(minutes, why, nowIso(), sessionId);
  const student = findUserById(session.student_id);
  const text = SAFETY_REPLIES[student?.locale ?? "en"].extended(minutes);
  db.prepare(
    "INSERT INTO tutor_messages (id, session_id, role, content, meta_json, created_at) VALUES (?, ?, 'system', ?, ?, ?)",
  ).run(newId("msg"), sessionId, text, JSON.stringify({ reason: why, minutes }), nowIso());
  logAiAction({
    schoolId: teacher.schoolId,
    actorId: teacher.id,
    actorRole: teacher.role,
    feature: "tutor",
    provider: "none",
    status: "limit_extended",
    summary: why,
  });
  return getSessionView(sessionId)!;
}

export interface MonitorRow {
  sessionId: string;
  studentId: string;
  studentName: string;
  spaceTitle: string;
  className: string;
  status: SessionStatus;
  startedAt: string;
  lastActivityAt: string;
  messageCount: number;
  offloadAttempts: number;
  helpRequested: boolean;
  solutionsShown: number;
  durationSeconds: number;
  alertCount: number;
}

/** Sessions in a teacher's classes: the open ones first, then recent activity. */
export function listMonitor(teacherId: string, days = 7): MonitorRow[] {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const rows = getDb()
    .prepare(
      `${SESSION_SELECT}
       WHERE c.teacher_id = ? AND (ts.status = 'active' OR ts.started_at >= ?)
       ORDER BY ts.status = 'active' DESC, ts.last_activity_at DESC
       LIMIT 60`,
    )
    .all(teacherId, since) as unknown as SessionRow[];
  return rows.map((row) => {
    const alerts = getDb()
      .prepare("SELECT COUNT(*) AS n FROM safety_alerts WHERE session_id = ?")
      .get(row.id) as { n: number };
    return {
      sessionId: row.id,
      studentId: row.student_id,
      studentName: row.student_name,
      spaceTitle: row.space_title,
      className: row.class_name,
      status: row.status,
      startedAt: row.started_at,
      lastActivityAt: row.last_activity_at,
      messageCount: row.message_count,
      offloadAttempts: row.offload_attempts,
      helpRequested: row.help_requested === 1,
      solutionsShown: row.solutions_shown,
      durationSeconds: row.duration_seconds,
      alertCount: alerts.n,
    };
  });
}

export function studentName(studentId: string): string {
  return findUserById(studentId)?.name ?? "Student";
}
