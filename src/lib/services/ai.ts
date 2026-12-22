import { getDb } from "@/lib/db/connection";
import { findUserById } from "@/lib/auth/user";
import { addDays, todayInZone } from "@/lib/domain/dates";
import { findFeedbackFlags, reviseFeedback, type FeedbackFlag } from "@/lib/domain/feedback-language";
import { gradeAnswer } from "@/lib/domain/grades";
import { solvedProblems } from "@/lib/ai/problems";
import { createSessionRecap } from "@/lib/ai/recap";
import { parseProblems } from "@/lib/ai/space";
import { saysStuck } from "@/lib/ai/scaffold";
import {
  checkFeedback,
  differentiateText,
  draftAssignmentReport,
  draftCheckIn,
  draftChildSummary,
  draftSessionSummary,
  draftSupportPlan,
  type CheckInFact,
} from "@/lib/ai/feature-tools";
import { translateText } from "@/lib/ai/tools";
import { logAiAction } from "./audit";
import { canMessage, getMessage } from "./messages";
import { getChildDetail } from "./parent";
import { getSchool } from "./school";
import { getStudentSignals } from "./signals";
import { getSubmissionForTeacher } from "./teacher";
import { canViewSession, endSession, getSessionRow, getSessionView, type SessionView } from "./tutor";
import type { AttendanceStatus, Question, User } from "@/lib/types";

/**
 * Use-case functions for the AI features. Each one checks who may ask, gathers
 * the smallest set of facts the feature needs, runs the tool, and writes the
 * audit row. Pages and API routes call these; nothing here is reachable
 * without a signed-in user and a relationship to the student.
 *
 * Every result is a draft for a person to review, with three exceptions that are shown at
 * once: the session recap, which is a coaching turn in the transcript, a message
 * translation, which is stored beside the original and labelled as a machine translation,
 * and the child summary, which restates for a family only what that family can already see
 * and is labelled as written by AI.
 */

export class AiFeatureError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AiFeatureError";
  }
}

interface ToolResult {
  provider: string;
  model: string;
  fallback: boolean;
}

function audited<T extends ToolResult>(
  actor: User,
  feature: string,
  result: T,
  summary: string,
  flags: string[] = [],
): T {
  logAiAction({
    schoolId: actor.schoolId,
    actorId: actor.id,
    actorRole: actor.role,
    feature,
    provider: result.provider,
    model: result.model,
    status: result.fallback ? "fallback" : "ok",
    summary,
    flags,
  });
  return result;
}

/* --------------------------------------------------------- session summary */

/**
 * A summary of one study-partner session for the teacher of the class (or a
 * leader). The student and the family never see it. The transcript is sent as
 * stored, with personal details already redacted.
 */
export async function summarizeSession(actor: User, sessionId: string) {
  if (actor.role !== "teacher" && actor.role !== "leader") {
    throw new AiFeatureError("forbidden", "Only an educator can summarise a session.");
  }
  const row = getSessionRow(sessionId);
  if (!row) throw new AiFeatureError("not_found", "Session not found.");
  if (!canViewSession(actor, row)) {
    throw new AiFeatureError("forbidden", "You do not teach this class.");
  }
  const view = getSessionView(sessionId);
  if (!view) throw new AiFeatureError("not_found", "Session not found.");

  const studentMessages = view.messages.filter((message) => message.role === "student");
  if (studentMessages.length === 0) {
    throw new AiFeatureError("invalid", "There is nothing to summarise yet.");
  }
  const space = getDb()
    .prepare("SELECT problems_json FROM tutor_spaces WHERE id = ?")
    .get(row.space_id) as { problems_json: string } | undefined;
  const problems = parseProblems(space?.problems_json ?? "[]");
  const transcript = view.messages
    .filter(
      (message) =>
        message.role !== "system" && message.meta.greeting !== true && message.meta.recap !== true,
    )
    .slice(-40)
    .map((message) => ({
      role: message.role as "student" | "tutor" | "teacher",
      text: message.content.slice(0, 600),
    }));
  const levels = view.messages
    .filter((message) => message.role === "tutor" && typeof message.meta.level === "number")
    .map((message) => message.meta.level as number);

  const result = await draftSessionSummary({
    studentFirstName: view.studentName.split(" ")[0],
    topic: row.topic,
    gradeLevel: findUserById(row.student_id)?.gradeLevel ?? 5,
    durationMinutes: Math.max(1, Math.round(view.durationSeconds / 60)),
    metrics: {
      studentMessages: studentMessages.length,
      solved: solvedProblems(problems, view.messages).length,
      stuck: studentMessages.filter((message) => saysStuck(message.content)).length,
      offloadAttempts: view.offloadAttempts,
      helpRequested: view.helpRequested,
      solutionsShown: view.solutionsShown,
      highestHintLevel: levels.length > 0 ? Math.max(...levels) : 0,
    },
    transcript,
  });
  return audited(actor, "session_summary", result, row.space_title);
}

/* ------------------------------------------------------- assignment report */

export interface ReportStudent {
  studentId: string;
  name: string;
  /** Points earned on the items a rule could score. */
  correct: number;
  /** Points possible on those items. */
  total: number;
}

interface SubmissionRow {
  student_id: string;
  student_name: string;
  answers_json: string;
  status: string;
}

function commonWrongAnswers(question: Question, wrong: string[]): { answer: string; count: number }[] {
  if (question.type !== "multiple_choice" || !question.options) return [];
  const counts = new Map<string, number>();
  for (const raw of wrong) {
    const option = question.options[Number(raw)];
    if (option === undefined) continue;
    counts.set(option, (counts.get(option) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([answer, count]) => ({ answer, count }));
}

/**
 * What one assignment shows about a class: where the gaps are, what the wrong
 * answers suggest, and which students to check in with. No student name is
 * sent to the model; the list of students to check in with is worked out here
 * from the scores, by the same rule for everyone, and returned beside the
 * draft.
 */
export async function reportOnAssignment(teacher: User, assignmentId: string) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can run an assignment report.");
  }
  const db = getDb();
  const row = db
    .prepare(
      `SELECT a.id, a.title, a.subject, a.questions_json, c.grade_level
       FROM assignments a JOIN classes c ON c.id = a.class_id
       WHERE a.id = ? AND c.teacher_id = ?`,
    )
    .get(assignmentId, teacher.id) as
    | { id: string; title: string; subject: string; questions_json: string; grade_level: number }
    | undefined;
  if (!row) throw new AiFeatureError("not_found", "Assignment not found.");
  const questions = JSON.parse(row.questions_json) as Question[];
  const submissions = db
    .prepare(
      `SELECT s.student_id, s.answers_json, s.status, u.name AS student_name
       FROM submissions s JOIN users u ON u.id = s.student_id WHERE s.assignment_id = ?`,
    )
    .all(assignmentId) as unknown as SubmissionRow[];
  const turnedIn = submissions.filter((submission) => submission.status !== "assigned");
  if (turnedIn.length === 0) {
    throw new AiFeatureError("invalid", "No work has been turned in yet.");
  }
  const answers = turnedIn.map(
    (submission) => JSON.parse(submission.answers_json) as Record<string, string>,
  );

  let earned = 0;
  let possible = 0;
  const perStudent = new Map<string, { correct: number; total: number }>();
  const questionStats = questions.map((question) => {
    const judged = answers
      .map((answer) => gradeAnswer(question, answer[question.id]))
      .filter((correct): correct is boolean => correct !== null);
    const right = judged.filter(Boolean).length;
    const wrong = judged.filter((correct) => !correct).length;
    for (const [index, correct] of answers
      .map((answer) => gradeAnswer(question, answer[question.id]))
      .entries()) {
      if (correct === null) continue;
      earned += correct ? question.points : 0;
      possible += question.points;
      const student = turnedIn[index];
      const tally = perStudent.get(student.student_id) ?? { correct: 0, total: 0 };
      tally.correct += correct ? question.points : 0;
      tally.total += question.points;
      perStudent.set(student.student_id, tally);
    }
    return {
      prompt: question.prompt,
      type: question.type,
      correctRate: judged.length === 0 ? null : right / judged.length,
      commonWrong: commonWrongAnswers(
        question,
        answers
          .map((answer) => answer[question.id])
          .filter((raw): raw is string => raw !== undefined && gradeAnswer(question, raw) === false),
      ),
      explanation: question.explanation ?? "",
    };
  });

  const students: ReportStudent[] = turnedIn
    .map((submission) => {
      const tally = perStudent.get(submission.student_id) ?? { correct: 0, total: 0 };
      return { studentId: submission.student_id, name: submission.student_name, ...tally };
    })
    // The same rule for every student: under 60% of the points a rule could score.
    .filter((student) => student.total > 0 && student.correct / student.total < 0.6)
    .sort((a, b) => a.correct / a.total - b.correct / b.total || a.name.localeCompare(b.name));

  const result = await draftAssignmentReport({
    assignmentTitle: row.title,
    subject: row.subject,
    gradeLevel: row.grade_level,
    assigned: submissions.length,
    submitted: turnedIn.length,
    averagePct: possible === 0 ? null : earned / possible,
    questions: questionStats,
  });
  const output = audited(teacher, "assignment_report", result, row.title);
  return { ...output, students, assigned: submissions.length, submitted: turnedIn.length };
}

/* ---------------------------------------------------------- feedback check */

/**
 * Check the wording of a feedback comment before the teacher releases it. The
 * rule-based check always runs, so the clearest cases are caught whichever
 * provider is in use; the model's flags are added to it. Advisory only: the
 * teacher decides what to send.
 */
export async function checkFeedbackDraft(teacher: User, submissionId: string, comment: string) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can check feedback.");
  }
  const detail = getSubmissionForTeacher(teacher.id, submissionId);
  if (!detail) throw new AiFeatureError("forbidden", "You do not teach this class.");
  const text = comment.trim();
  if (text.length < 5) throw new AiFeatureError("invalid", "Write the feedback first.");

  const result = await checkFeedback({
    comment: text,
    assignmentTitle: detail.assignmentTitle,
    rubric: detail.rubric,
    results: detail.questions.map((question) => ({
      prompt: question.prompt,
      correct: detail.breakdown.find((item) => item.questionId === question.id)?.correct ?? null,
    })),
  });

  const floor = findFeedbackFlags(text);
  const seen = new Set(floor.map((flag) => flag.phrase.toLowerCase()));
  const flags: FeedbackFlag[] = [
    ...floor,
    ...result.data.flags.filter((flag) => !seen.has(flag.phrase.toLowerCase())),
  ];
  // The suggested revision must not put back wording the rules flagged. The
  // model's revision goes through the same rule-based pass as the teacher's
  // own comment, so anything flagged is swapped or marked for rewriting.
  const revised = floor.length > 0 ? reviseFeedback(result.data.revised) : result.data.revised;
  const output = audited(teacher, "feedback_check", result, detail.assignmentTitle, [
    ...new Set(flags.map((flag) => flag.kind)),
  ]);
  return { ...output, data: { ...result.data, flags, revised } };
}

/* ---------------------------------------------------------------- check-in */

function checkInFacts(studentId: string, teacherId: string, today: string): CheckInFact[] {
  const db = getDb();
  const since = addDays(today, -30);
  const attendance = db
    .prepare("SELECT status, COUNT(*) AS n FROM attendance WHERE student_id = ? AND date >= ? GROUP BY status")
    .all(studentId, since) as unknown as { status: AttendanceStatus; n: number }[];
  const count = (statuses: AttendanceStatus[]): number =>
    attendance
      .filter((row) => statuses.includes(row.status))
      .reduce((sum, row) => sum + row.n, 0);
  const absent = count(["absent", "excused"]);
  const late = count(["late"]);

  // Only the work set in this teacher's own classes. A message from one
  // teacher that names another teacher's assignment cannot be explained or
  // checked by the person sending it.
  const work = (from: string, to: string, limit: number) =>
    db
      .prepare(
        `SELECT a.title, a.due_date FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         JOIN classes c ON c.id = a.class_id
         WHERE s.student_id = ? AND c.teacher_id = ? AND s.status = 'assigned' AND a.status = 'published'
           AND a.due_date >= ? AND a.due_date <= ?
         ORDER BY a.due_date LIMIT ?`,
      )
      .all(studentId, teacherId, from, to, limit) as unknown as { title: string; due_date: string }[];
  // Work due today is still due, not missing: it is counted as due soon.
  const missing = work("0000-01-01", addDays(today, -1), 3).map((row) => row.title);
  const dueSoon = work(today, addDays(today, 7), 100).length;

  const tutor = db
    .prepare(
      "SELECT COALESCE(SUM(duration_seconds), 0) AS seconds FROM tutor_sessions WHERE student_id = ? AND started_at >= ?",
    )
    .get(studentId, `${addDays(today, -7)}T00:00:00.000Z`) as { seconds: number };
  const minutes = Math.round(tutor.seconds / 60);

  const facts: CheckInFact[] = [];
  if (absent > 0) facts.push({ kind: "absent_days", days: absent });
  if (late > 0) facts.push({ kind: "late_days", days: late });
  if (missing.length > 0) facts.push({ kind: "missing_work", titles: missing });
  if (dueSoon > 0) facts.push({ kind: "due_soon", count: dueSoon });
  if (minutes > 0) facts.push({ kind: "tutor_minutes", minutes });
  if (facts.length === 0) facts.push({ kind: "on_track" });
  return facts;
}

/**
 * Draft a short message to a family about one student, in the family's
 * language, from the attendance record and the work set in the teacher's own
 * classes. The draft may say only what
 * is in the returned facts: no risk level, no behaviour, no score. The
 * teacher reads and edits it, then sends it from the messages page.
 */
export async function draftCheckInMessage(teacher: User, studentId: string, recipientId: string) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can draft a check-in.");
  }
  // The draft reads a student's record, so two things must hold whoever the
  // recipient is: the teacher teaches the student, and the recipient is the
  // student's parent or guardian. `canMessage` alone is not enough, because it
  // lets a teacher write to any leader in the school about anything.
  const db = getDb();
  const teaches = db
    .prepare(
      `SELECT 1 AS ok FROM enrollments e JOIN classes c ON c.id = e.class_id
       WHERE e.student_id = ? AND c.teacher_id = ? AND c.school_id = ?`,
    )
    .get(studentId, teacher.id, teacher.schoolId);
  if (!teaches) throw new AiFeatureError("forbidden", "You do not teach this student.");
  const guardian = db
    .prepare("SELECT 1 AS ok FROM guardian_links WHERE parent_id = ? AND student_id = ?")
    .get(recipientId, studentId);
  if (!guardian) {
    throw new AiFeatureError("forbidden", "This person is not the student's parent or guardian.");
  }
  if (!canMessage(teacher, recipientId, studentId)) {
    throw new AiFeatureError("forbidden", "You cannot message this family about this student.");
  }
  const student = findUserById(studentId);
  const recipient = findUserById(recipientId);
  if (!student || student.role !== "student" || !recipient) {
    throw new AiFeatureError("not_found", "Student not found.");
  }
  const today = todayInZone(getSchool(teacher.schoolId).timezone);
  const facts = checkInFacts(studentId, teacher.id, today);

  const result = await draftCheckIn({
    parentName: recipient.name.split(" ")[0],
    childFirstName: student.name.split(" ")[0],
    teacherName: teacher.name,
    locale: recipient.locale,
    facts,
  });
  const output = audited(teacher, "check_in", result, `${student.name.split(" ")[0]} → ${recipient.name}`);
  return { ...output, facts };
}

/* ----------------------------------------------------------- child summary */

/**
 * A plain-language summary of a child for their parent or guardian, in the
 * family's language. It is built from what the family can already see on the
 * child's page: the week's attendance, work due, approved feedback and study-partner use.
 */
export async function summarizeChild(parent: User, studentId: string) {
  if (parent.role !== "parent") {
    throw new AiFeatureError("forbidden", "Only a parent or guardian can ask for this summary.");
  }
  const detail = getChildDetail(parent.id, studentId);
  if (!detail) throw new AiFeatureError("not_found", "Child not found.");
  const today = todayInZone(getSchool(parent.schoolId).timezone);
  const toDo = detail.assignments.filter((assignment) => assignment.status === "assigned");
  const recent = detail.tutor.sessions.filter((session) => session.startedAt >= `${addDays(today, -7)}T00:00:00.000Z`);
  // The summary is about the week, so the attendance it reports is the week's
  // (today and the six days before), not the term's. The child's page shows the
  // last 20 school days, which covers it.
  const week = detail.attendance.recent.filter((record) => record.date >= addDays(today, -6));
  const daysWith = (status: AttendanceStatus): number =>
    week.filter((record) => record.status === status).length;

  const result = await draftChildSummary({
    childFirstName: detail.child.name.split(" ")[0],
    gradeLevel: detail.child.gradeLevel,
    locale: parent.locale,
    attendance: {
      days: week.length,
      absent: daysWith("absent") + daysWith("excused"),
      late: daysWith("late"),
      excused: daysWith("excused"),
    },
    work: {
      missing: toDo
        .filter((assignment) => assignment.dueDate < today)
        .map((assignment) => assignment.title),
      dueSoon: toDo
        .filter((assignment) => assignment.dueDate >= today && assignment.dueDate <= addDays(today, 7))
        .map((assignment) => assignment.title),
    },
    feedback: detail.assignments
      .filter((assignment) => assignment.feedback)
      .slice(0, 2)
      .map((assignment) => ({ title: assignment.title, comment: assignment.feedback as string })),
    tutor: {
      sessions: recent.length,
      minutes: detail.tutor.minutes7d,
      offloadAttempts: detail.tutor.offloadAttempts7d,
      solutionsShown: detail.tutor.solutionsShown7d,
    },
  });
  return audited(parent, "child_summary", result, detail.child.name.split(" ")[0]);
}

/* ------------------------------------------------------ message translation */

/**
 * Translate a message for the person who received it, into their own
 * language. The translation is stored beside the original and labelled as a
 * machine translation. `reader_translated` says the reader asked for it, which
 * is what tells a machine translation from one the school wrote itself.
 * `ai_assisted` is not touched: it says the sender wrote the message with AI.
 * A message already in the reader's language is left alone.
 */
export async function translateMessage(user: User, messageId: string) {
  const message = getMessage(user, messageId);
  if (!message) throw new AiFeatureError("not_found", "Message not found.");
  // Only the reader's request replaces the stored translation. The sender
  // composes in their own language and translates before sending.
  if (message.recipientId !== user.id) {
    throw new AiFeatureError("forbidden", "Only the person who received a message can translate it.");
  }
  if (message.sourceLocale === user.locale) {
    throw new AiFeatureError("invalid", "This message is already in your language.");
  }
  if (message.translatedBody && message.targetLocale === user.locale) {
    return {
      data: { text: message.translatedBody, targetLocale: user.locale, machine: true as const, available: true },
      provider: "none",
      model: "stored",
      fallback: false,
      cached: true,
    };
  }
  const result = await translateText({ text: message.body, targetLocale: user.locale });
  if (result.data.available) {
    // `ai_assisted` is left alone: it says the sender wrote the message with AI.
    getDb()
      .prepare("UPDATE messages SET translated_body = ?, target_locale = ?, reader_translated = 1 WHERE id = ?")
      .run(result.data.text, user.locale, messageId);
  }
  audited(user, "translate", result, `${message.sourceLocale} → ${user.locale}`);
  return { ...result, cached: false };
}

/* ------------------------------------------------------------ differentiate */

/**
 * Adapt a passage at three levels for one of the teacher's classes. The
 * result is shown beside the original; nothing is saved or published.
 */
export async function differentiatePassage(teacher: User, input: { classId: string; text: string }) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can differentiate a text.");
  }
  const cls = getDb()
    .prepare("SELECT subject, grade_level FROM classes WHERE id = ? AND teacher_id = ?")
    .get(input.classId, teacher.id) as { subject: string; grade_level: number } | undefined;
  if (!cls) throw new AiFeatureError("not_found", "Class not found.");
  const passage = input.text.trim();
  if (passage.length < 20) {
    throw new AiFeatureError("invalid", "Paste a passage of at least 20 characters.");
  }
  const result = await differentiateText({
    title: "Passage",
    text: passage,
    subject: cls.subject,
    gradeLevel: cls.grade_level,
  });
  return audited(teacher, "differentiate", result, cls.subject);
}

/* ------------------------------------------------------------- support plan */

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

/* ------------------------------------------------------------ session recap */

/**
 * End a session and, when it was still open, add the student's recap. The
 * recap is a coaching turn: it follows the tutor's rules and never states an
 * answer.
 */
export async function endSessionWithRecap(user: User, sessionId: string): Promise<SessionView> {
  const row = getSessionRow(sessionId);
  if (!row) throw new AiFeatureError("not_found", "Session not found.");
  if (!canViewSession(user, row) || (user.role === "student" && row.student_id !== user.id)) {
    throw new AiFeatureError("forbidden", "You cannot end this session.");
  }
  const wasActive = row.status === "active";
  endSession(sessionId, user);
  if (wasActive) await createSessionRecap(sessionId);
  return getSessionView(sessionId)!;
}
