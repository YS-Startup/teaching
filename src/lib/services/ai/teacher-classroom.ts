import { getDb, withTransaction } from "@/lib/db/connection";
import { runFeature } from "@/lib/ai/feature-tools";
import { containsFinalAnswer } from "@/lib/ai/guardrails";
import { selectProblem } from "@/lib/ai/problems";
import { parseGuardrails, parseProblems } from "@/lib/ai/space";
import { addDays, todayInZone } from "@/lib/domain/dates";
import { logAiAction } from "../audit";
import { canMessage, sendMessage } from "../messages";
import { getSchool } from "../school";
import { getClassHandoff } from "../teacher";
import { canViewSession, getSessionRow, listSpacesForTeacher, validateProblems } from "../tutor";
import { isLocale, LOCALES, type Locale, type SpaceGuardrails, type SpaceProblem, type User } from "@/lib/types";
import { AiFeatureError, audited } from "./core";

/**
 * Teacher features for tutor spaces, class insight and the substitute hand-off. Each function checks who may ask, gathers the smallest set of facts
 * the feature needs, runs the feature, and writes the audit row.
 */

const AI_USE_DAYS = 30;

interface OwnClass {
  id: string;
  name: string;
  subject: string;
  grade_level: number;
}

function requireTeacher(user: User, what: string): void {
  if (user.role !== "teacher") {
    throw new AiFeatureError("forbidden", `Only a teacher can ${what}.`);
  }
}

/** The teacher's own class, or a 404 that says nothing about other classes. */
function ownClass(teacher: User, classId: string): OwnClass {
  const cls = getDb()
    .prepare("SELECT id, name, subject, grade_level FROM classes WHERE id = ? AND teacher_id = ? AND school_id = ?")
    .get(classId, teacher.id, teacher.schoolId) as OwnClass | undefined;
  if (!cls) throw new AiFeatureError("not_found", "Class not found.");
  return cls;
}

/** Guardrails a teacher sent with the form. Anything missing takes the strictest setting. */
function readGuardrails(value: unknown): SpaceGuardrails {
  const raw = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const step = raw.maxHintLevel;
  if (step !== undefined && step !== 1 && step !== 2 && step !== 3) {
    throw new AiFeatureError("invalid", "The highest hint step must be 1, 2 or 3.");
  }
  return {
    noDirectAnswers: raw.noDirectAnswers !== false,
    workedExampleAfterAttempt: raw.workedExampleAfterAttempt === true,
    maxHintLevel: (step ?? 3) as 1 | 2 | 3,
  };
}

export interface SpaceDraftInput {
  classId: string;
  title: string;
  topic: string;
  guardrails: unknown;
  instructions: string;
}

/** The facts both space features are given: the space as the teacher has it so far, and the class behind it. */
function spaceFacts(teacher: User, input: SpaceDraftInput) {
  const cls = ownClass(teacher, input.classId);
  const topic = input.topic.trim().slice(0, 200);
  if (topic.length < 3) throw new AiFeatureError("invalid", "Write a topic of at least 3 characters.");
  const title = input.title.trim().slice(0, 120) || topic;
  return {
    title,
    topic,
    subject: cls.subject,
    gradeLevel: cls.grade_level,
    guardrails: readGuardrails(input.guardrails),
    instructions: input.instructions.trim().slice(0, 1000),
  };
}

/**
 * Draft three reference problems for a space the teacher is setting up. The
 * problems are checked with the same rule that governs what a space may
 * store, and returned for the form: nothing is saved until the teacher saves
 * the space.
 */
export async function draftSpaceProblems(teacher: User, input: SpaceDraftInput) {
  requireTeacher(teacher, "draft reference problems for a space.");
  const facts = spaceFacts(teacher, input);
  const result = await runFeature("space_problems", facts);
  let problems: SpaceProblem[];
  try {
    problems = validateProblems(result.data.problems);
  } catch {
    throw new AiFeatureError("invalid", "The draft problems were not usable. Draft them again.");
  }
  return audited(
    teacher,
    "space_problems",
    { ...result, data: { ...result.data, problems } },
    `${facts.title} · ${facts.subject}`,
  );
}

/**
 * Draft the instructions a space gives the study partner. The draft is
 * returned for the form: nothing is saved until the teacher saves the space.
 */
export async function draftSpaceInstructions(teacher: User, input: SpaceDraftInput) {
  requireTeacher(teacher, "draft the instructions of a space.");
  const facts = spaceFacts(teacher, input);
  const result = await runFeature("space_instructions", facts);
  return audited(teacher, "space_instructions", result, `${facts.title} · ${facts.subject}`);
}

/**
 * Draft a 45-minute lesson a substitute can run, from the work still due and
 * the open spaces of one of the teacher's classes. No student is named and
 * nothing about a student's record is sent.
 */
export async function draftCoverLesson(teacher: User, classId: string) {
  requireTeacher(teacher, "draft a cover lesson.");
  const handoff = getClassHandoff(teacher.id, classId);
  if (!handoff) throw new AiFeatureError("not_found", "Class not found.");
  const spaces = listSpacesForTeacher(teacher.id)
    .filter((space) => space.classId === classId && space.active)
    .sort((a, b) => a.title.localeCompare(b.title))
    .slice(0, 6);

  const result = await runFeature("cover_lesson", {
    className: handoff.class.name,
    subject: handoff.class.subject,
    gradeLevel: handoff.class.gradeLevel,
    period: handoff.class.period ?? "",
    rosterSize: handoff.roster.length,
    // Only the title, the due date and the description: the questions and the
    // rubric are for the class, not for a model.
    workDue: handoff.assignments.slice(0, 6).map((assignment) => ({
      title: assignment.title.slice(0, 160),
      dueDate: assignment.dueDate,
      description: assignment.description.slice(0, 400),
    })),
    spaces: spaces.map((space) => ({
      title: space.title.slice(0, 160),
      topic: space.topic.slice(0, 200),
      instructions: space.instructions.slice(0, 600),
      guardrails: space.guardrails,
      timeLimitMinutes: space.timeLimitMinutes,
    })),
  });
  return audited(teacher, "cover_lesson", result, handoff.class.name);
}

export interface ClassSpaceUsage {
  title: string;
  topic: string;
  guardrails: SpaceGuardrails;
  sessions: number;
  minutes: number;
  students: number;
  messages: number;
  answerRequests: number;
  solutionsShown: number;
  helpRequests: number;
  highestHintStep: number;
}

/** Counts for one space over the period. Only counts leave the database. */
function spaceUsage(spaceId: string, since: string): Omit<ClassSpaceUsage, "title" | "topic" | "guardrails"> {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COUNT(*) AS sessions,
              COALESCE(SUM(
                CASE WHEN ts.status = 'active'
                  -- A session that is still open has not written its duration yet: count the time since it
                  -- started, up to its limit, so a live session is not reported as no minutes at all.
                  THEN MAX(ts.duration_seconds, MIN(CAST((julianday('now') - julianday(ts.started_at)) * 86400 AS INTEGER), (sp.time_limit_minutes + ts.extra_minutes) * 60))
                  ELSE ts.duration_seconds END), 0) AS seconds,
              COUNT(DISTINCT ts.student_id) AS students,
              COALESCE(SUM(ts.message_count), 0) AS messages,
              COALESCE(SUM(ts.offload_attempts), 0) AS answer_requests,
              COALESCE(SUM(ts.solutions_shown), 0) AS solutions,
              COALESCE(SUM(ts.help_requested), 0) AS help_requests
       FROM tutor_sessions ts JOIN tutor_spaces sp ON sp.id = ts.space_id
       WHERE ts.space_id = ? AND ts.started_at >= ?`,
    )
    .get(spaceId, since) as {
    sessions: number;
    seconds: number;
    students: number;
    messages: number;
    answer_requests: number;
    solutions: number;
    help_requests: number;
  };
  const step = db
    .prepare(
      `SELECT MAX(CAST(json_extract(tm.meta_json, '$.level') AS INTEGER)) AS step
       FROM tutor_messages tm JOIN tutor_sessions ts ON ts.id = tm.session_id
       WHERE ts.space_id = ? AND ts.started_at >= ? AND tm.role = 'tutor'`,
    )
    .get(spaceId, since) as { step: number | null };
  return {
    sessions: row.sessions,
    minutes: Math.round(row.seconds / 60),
    students: row.students,
    messages: row.messages,
    answerRequests: row.answer_requests,
    solutionsShown: row.solutions,
    helpRequests: row.help_requests,
    highestHintStep: Math.min(3, Math.max(0, step.step ?? 0)),
  };
}

/**
 * Describe how a class used the study partner in the last 30 days and suggest
 * adjustments to a space. The counts are worked out by rule and returned
 * beside the draft, so the teacher can check the description against them.
 */
export async function describeClassAiUse(teacher: User, classId: string) {
  requireTeacher(teacher, "see how a class uses the study partner.");
  const cls = ownClass(teacher, classId);
  const since = new Date(Date.now() - AI_USE_DAYS * 86_400_000).toISOString();
  const usage: ClassSpaceUsage[] = listSpacesForTeacher(teacher.id)
    .filter((space) => space.classId === classId)
    .sort((a, b) => a.title.localeCompare(b.title))
    .slice(0, 12)
    .map((space) => ({
      title: space.title.slice(0, 160),
      topic: space.topic.slice(0, 200),
      guardrails: space.guardrails,
      ...spaceUsage(space.id, since),
    }));
  if (usage.length === 0) {
    throw new AiFeatureError("invalid", "This class has no study-partner spaces yet.");
  }

  const result = await runFeature("class_ai_use", {
    className: cls.name,
    subject: cls.subject,
    gradeLevel: cls.grade_level,
    days: AI_USE_DAYS,
    spaces: usage,
  });
  return audited(teacher, "class_ai_use", { ...result, usage }, cls.name);
}

/** A question that cannot state an answer, whatever the problem. */
const SAFE_QUESTION = "What have you tried so far, and what would you try next?";

/**
 * Draft a short message a teacher can send into a live session. The draft is
 * checked against the space's reference problems and replaced with a question
 * when it states an answer. Nothing is sent: the teacher sends it from the
 * session page.
 */
export async function draftTeacherReply(teacher: User, sessionId: string) {
  requireTeacher(teacher, "draft a message for a session.");
  const row = getSessionRow(sessionId);
  // Another teacher's session is reported as missing, so nothing about it leaks.
  if (!row || !canViewSession(teacher, row)) throw new AiFeatureError("not_found", "Session not found.");
  if (row.status !== "active") throw new AiFeatureError("not_found", "This session has ended.");

  const db = getDb();
  const space = db
    .prepare("SELECT guardrails_json, problems_json FROM tutor_spaces WHERE id = ?")
    .get(row.space_id) as { guardrails_json: string; problems_json: string } | undefined;
  if (!space) throw new AiFeatureError("not_found", "Space not found.");
  const guardrails = parseGuardrails(space.guardrails_json);
  const problems = parseProblems(space.problems_json);

  // The last eight turns, as stored. The fixed system notices are left out.
  const turns = db
    .prepare(
      `SELECT role, content, meta_json FROM tutor_messages
       WHERE session_id = ? AND role != 'system' ORDER BY created_at, rowid`,
    )
    .all(sessionId) as unknown as { role: string; content: string; meta_json: string }[];
  const recent = turns.slice(-8).map((message) => ({
    role: message.role as "student" | "tutor" | "teacher",
    text: message.content.slice(0, 600),
  }));
  const levels = turns
    .filter((message) => message.role === "tutor")
    .map((message) => {
      try {
        const meta = JSON.parse(message.meta_json) as { level?: unknown };
        return typeof meta.level === "number" ? meta.level : null;
      } catch {
        return null;
      }
    })
    .filter((level): level is number => level !== null);
  const hintStep = Math.min(3, Math.max(0, levels.length > 0 ? levels[levels.length - 1] : 0));

  const result = await runFeature("teacher_reply", { topic: row.topic, hintStep, guardrails, turns: recent });

  const problem = selectProblem(
    problems,
    recent
      .filter((turn) => turn.role !== "teacher")
      .map((turn) => turn.text)
      .join(" "),
  );
  let { message, why } = result.data;
  let replaced = false;
  // Checked against every problem in the space, not only the one the conversation names.
  const statesAnswer = (text: string) => problems.some((candidate) => containsFinalAnswer(text, candidate));
  if (statesAnswer(message)) {
    const withPrompt = problem
      ? `What have you tried so far with "${problem.prompt}", and what would you try next?`
      : SAFE_QUESTION;
    message = statesAnswer(withPrompt) ? SAFE_QUESTION : withPrompt;
    why = `${why} The first draft stated an answer, so it was replaced with a question.`.trim();
    replaced = true;
  }

  return audited(
    teacher,
    "teacher_reply",
    { ...result, data: { message: message.slice(0, 600), why }, replaced },
    row.space_title,
    replaced ? ["answer_withheld"] : [],
  );
}

function classWork(classId: string, where: string, ...args: string[]): { title: string; due_date: string }[] {
  return getDb()
    .prepare(
      `SELECT title, due_date FROM assignments
       WHERE class_id = ? AND status = 'published' AND ${where}
       ORDER BY due_date, title LIMIT 6`,
    )
    .all(classId, ...args) as unknown as { title: string; due_date: string }[];
}

/**
 * Draft a class update for families, in the school's three languages, from
 * the work set and due and the space topics. Nothing about a student is sent.
 * The teacher edits all three versions and sends them.
 */
export async function draftClassUpdate(teacher: User, input: { classId: string; notes: string }) {
  requireTeacher(teacher, "draft a class update.");
  const cls = ownClass(teacher, input.classId);
  const today = todayInZone(getSchool(teacher.schoolId).timezone);

  const workSet = classWork(cls.id, "substr(created_at, 1, 10) >= ? AND substr(created_at, 1, 10) <= ?", addDays(today, -7), today);
  const workDue = classWork(cls.id, "due_date >= ? AND due_date <= ?", today, addDays(today, 14));
  const spaceTopics = [
    ...new Set(
      listSpacesForTeacher(teacher.id)
        .filter((space) => space.classId === cls.id && space.active)
        .map((space) => space.topic.slice(0, 200)),
    ),
  ].slice(0, 5);

  const result = await runFeature("class_update", {
    className: cls.name,
    subject: cls.subject,
    gradeLevel: cls.grade_level,
    workSet: workSet.map((row) => ({ title: row.title.slice(0, 160), dueDate: row.due_date })),
    workDue: workDue.map((row) => ({ title: row.title.slice(0, 160), dueDate: row.due_date })),
    spaceTopics,
    notes: input.notes.trim().slice(0, 500),
  });
  return audited(teacher, "class_update", result, cls.name);
}

/**
 * Send a class update the teacher has read and edited. One message goes to
 * the primary guardian of each student in the class: the English text is the
 * body, the guardian's own language is stored beside it, and the message is
 * marked as written with AI. Returns how many were sent and how many students
 * the class has, so that a class with no guardian on file for some of its
 * students does not look fully reached.
 */
export function sendClassUpdate(
  teacher: User,
  classId: string,
  input: { subject: string; body: Record<Locale, string> },
): { sent: number; students: number } {
  requireTeacher(teacher, "send a class update.");
  const cls = ownClass(teacher, classId);
  const subject = input.subject.trim().slice(0, 200);
  if (!subject) throw new AiFeatureError("invalid", "Write a subject before you send.");
  for (const locale of LOCALES) {
    if (!input.body[locale]?.trim()) {
      throw new AiFeatureError("invalid", "Write the update in all three languages before you send.");
    }
  }

  const db = getDb();
  const students = db
    .prepare("SELECT student_id FROM enrollments WHERE class_id = ? ORDER BY student_id")
    .all(cls.id) as unknown as { student_id: string }[];
  // All or nothing: a failure part-way must not leave some families with the update and a retry to duplicate it.
  const sent = withTransaction(() => {
    let count = 0;
    for (const { student_id: studentId } of students) {
      const guardian = db
        .prepare(
          `SELECT g.parent_id, u.locale FROM guardian_links g JOIN users u ON u.id = g.parent_id
           WHERE g.student_id = ? AND g.is_primary = 1 ORDER BY g.parent_id LIMIT 1`,
        )
        .get(studentId) as { parent_id: string; locale: string } | undefined;
      if (!guardian || !canMessage(teacher, guardian.parent_id, studentId)) continue;
      const locale: Locale = isLocale(guardian.locale) ? guardian.locale : "en";
      sendMessage(teacher, {
        recipientId: guardian.parent_id,
        studentId,
        subject,
        body: input.body.en.trim(),
        translatedBody: locale === "en" ? undefined : input.body[locale].trim(),
        bodyLocale: "en",
        targetLocale: locale === "en" ? null : locale,
        aiAssisted: true,
      });
      count += 1;
    }
    return count;
  });

  logAiAction({
    schoolId: teacher.schoolId,
    actorId: teacher.id,
    actorRole: teacher.role,
    feature: "class_update",
    provider: "none",
    status: "sent",
    summary: `${cls.name} · ${sent} of ${students.length} students`,
  });
  return { sent, students: students.length };
}
