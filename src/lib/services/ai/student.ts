import { getDb } from "@/lib/db/connection";
import { getLesson } from "@/lib/ai-literacy";
import { runCoachTurn } from "@/lib/ai/coach";
import { runFeature } from "@/lib/ai/feature-tools";
import { SCHOOL_COACH_MODES, isSchoolCoachMode, type SchoolCoachMode } from "@/lib/ai/guardrails";
import { SAFETY_REPLIES } from "@/lib/ai/responses";
import { alertExcerpt, assessStudentMessage } from "@/lib/ai/safety";
import {
  cannedReply,
  concernReply,
  createAlert,
  handleCoachTurn,
  type CoachTurnMode,
} from "@/lib/ai/tutor";
import { logAiAction } from "../audit";
import { getAssignmentForStudent } from "../student";
import { getSessionView, type SessionView } from "../tutor";
import type { Locale, Question, User } from "@/lib/types";
import { AiFeatureError, audited } from "./core";
import { firstNameOf } from "@/lib/domain/names";

/**
 * Student-facing AI features. Each function checks who may ask, gathers the
 * smallest set of facts the feature needs, runs the feature, and writes the
 * audit row.
 */

/** How many times a student may ask for a starter on one question. */
const MAX_STARTERS = 5;

/**
 * The coaching turns a student may ask for in a study session: explain your
 * thinking, say it another way, word help, and the six subject turns.
 */
export type SessionCoachMode = CoachTurnMode | SchoolCoachMode;

const SESSION_COACH_MODES: readonly SessionCoachMode[] = ["self_explain", "rephrase", "word_help", ...SCHOOL_COACH_MODES];

export function isSessionCoachMode(value: unknown): value is SessionCoachMode {
  return typeof value === "string" && (SESSION_COACH_MODES as readonly string[]).includes(value);
}

/**
 * What a student may type for one of the six subject turns. The limit of each
 * is checked here, before anything is stored or sent, and the student is told
 * in Chinese what to type.
 */
function checkSchoolCoachText(mode: SchoolCoachMode, rawText: string): string {
  const text = rawText.trim();
  const length = Array.from(text).length;
  const invalid = (message: string) => new AiFeatureError("invalid", message);
  switch (mode) {
    case "coach_poetry":
      if (length === 0 || length > 80) throw invalid("请输入一句诗，不超过 80 个字。");
      return text;
    case "coach_essay":
      if (length === 0 || length > 600) throw invalid("请粘贴一段自己写的作文，不超过 600 个字。");
      return text;
    case "coach_wrong_answer":
      if (length === 0 || length > 300) throw invalid("请写下错题和你当时的做法，不超过 300 个字。");
      return text;
    case "coach_speaking":
      if (length === 0 || length > 200) throw invalid("请用英文写一两句话，不超过 200 个字符。");
      if (!/[A-Za-z]/.test(text)) throw invalid("请用英文写一两句话，里面要有英文字母。");
      return text;
    case "coach_hanzi":
      if (!/^[\u4e00-\u9fa5]$/u.test(text)) throw invalid("请只输入一个汉字。");
      return text;
    case "coach_review_plan":
      if (length === 0 || length > 100) throw invalid("请写下考试科目和剩余天数，不超过 100 个字。");
      return text;
  }
}

/**
 * A coaching turn in a study session: explain your thinking, say it another
 * way, word help, or one of the six subject turns. It runs through the study
 * partner's own pipeline, so the safety check, the answer check, the
 * transcript and the audit row are the same as on any other turn.
 */
export async function coachInSession(
  student: User,
  sessionId: string,
  mode: SessionCoachMode,
  rawText: string,
): Promise<SessionView> {
  if (student.role !== "student") {
    throw new AiFeatureError("forbidden", "Only a student can ask the study partner.");
  }
  const text = isSchoolCoachMode(mode) ? checkSchoolCoachText(mode, rawText) : rawText;
  // The pipeline handles the six subject turns the way it handles any turn that is not a restatement.
  await handleCoachTurn(sessionId, student, mode, text);
  return getSessionView(sessionId)!;
}

/**
 * A stuck starter on an assignment question. The teacher has opened the work
 * to coaching and set how far it may go. The coach asks one guiding question
 * and never states the answer; what the student typed is not stored, because
 * the product keeps no draft history. Only the number of helps is recorded.
 */
export async function stuckStarter(
  student: User,
  assignmentId: string,
  questionId: string,
  rawText: string,
) {
  if (student.role !== "student") {
    throw new AiFeatureError("forbidden", "Only a student can ask for a starter.");
  }
  const detail = getAssignmentForStudent(student.id, assignmentId);
  if (!detail) throw new AiFeatureError("not_found", "Assignment not found.");
  if (detail.submission.status !== "assigned") {
    throw new AiFeatureError("already_submitted", "This work has already been turned in.");
  }
  const db = getDb();
  const row = db
    .prepare("SELECT starter_level, questions_json FROM assignments WHERE id = ?")
    .get(assignmentId) as { starter_level: number; questions_json: string } | undefined;
  if (!row || row.starter_level < 1) {
    throw new AiFeatureError("forbidden", "The teacher has not opened this work to coaching.");
  }
  const question = (JSON.parse(row.questions_json) as Question[]).find((item) => item.id === questionId);
  if (!question) throw new AiFeatureError("not_found", "Question not found.");

  // One count per question, from the audit log: the student's text is never stored.
  const key = `${assignmentId}:${questionId}`;
  const used = (
    db
      .prepare("SELECT COUNT(*) AS n FROM ai_audit_log WHERE feature = 'stuck_starter' AND actor_id = ? AND summary = ?")
      .get(student.id, key) as { n: number }
  ).n;
  if (used >= MAX_STARTERS) {
    throw new AiFeatureError("starter_limit", "You have used all the help you can get on this question. Ask your teacher.");
  }
  const helpsLeft = MAX_STARTERS - used - 1;

  // Safety first, as on any student message.
  const text = rawText.trim().slice(0, 1000);
  const assessment = assessStudentMessage(text);
  const replies = SAFETY_REPLIES[student.locale];
  const flags: string[] = [];
  if (assessment.pii.length > 0) flags.push("personal_information");
  if (assessment.answerSeeking) flags.push("answer_seeking");
  if (assessment.distress.severity === "low") flags.push("distress_low");
  const log = (status: string, provider: string, model: string | null, extra: string[] = []) =>
    logAiAction({
      schoolId: student.schoolId,
      actorId: student.id,
      actorRole: student.role,
      feature: "stuck_starter",
      provider,
      model,
      status,
      summary: key,
      flags: [...flags, ...extra],
    });
  const canned = cannedReply(assessment, student.locale);
  if (canned) {
    createAlert(student, null, canned.category, canned.severity, alertExcerpt(assessment, text));
    log("safety_response", "none", null, [canned.category]);
    return { reply: canned.text, level: 0, helpsLeft };
  }

  // The hint is the teacher's own, and only from the third ask and only when the teacher allowed it.
  const hint = row.starter_level >= 2 && used >= 2 && question.hint ? question.hint : null;
  // The answer is used by the answer check only. It is never sent to the provider.
  const answer =
    question.type === "multiple_choice"
      ? (question.options?.[question.correctIndex ?? -1] ?? "")
      : (question.acceptedAnswers?.[0] ?? "");
  const result = await runCoachTurn({
    mode: "stuck_starter",
    text: assessment.redactedText,
    topic: detail.title,
    question: question.prompt,
    hint,
    gradeLevel: student.gradeLevel ?? 5,
    locale: student.locale,
    studentFirstName: firstNameOf(student.name),
    problems: answer
      ? [{ id: question.id, prompt: question.prompt, keywords: [], hints: [], steps: [], answer }]
      : [],
  });
  if (result.fallback) flags.push("provider_fallback");

  // The model's second look: its own reply is not shown.
  if (result.concern) flags.push("model_safety_flag");
  const fixed = result.concern ? concernReply(result.concern, student.locale) : null;
  if (result.concern && fixed) {
    createAlert(student, null, fixed.category, fixed.severity, alertExcerpt(assessment, text));
    log("safety_response", result.provider, result.model, [fixed.category]);
    return { reply: fixed.text, level: 0, helpsLeft };
  }

  const lowDistress = assessment.distress.severity === "low" || result.concern?.kind === "distress";
  const prefix: string[] = [];
  if (assessment.pii.length > 0) prefix.push(replies.piiCoach);
  if (lowDistress) prefix.push(replies.distressLowPrefix);
  if (assessment.answerSeeking) prefix.push(replies.answerSeekingPrefix);
  if (lowDistress) {
    createAlert(student, null, "distress", "low", alertExcerpt(assessment, text));
  } else if (assessment.pii.length > 0) {
    createAlert(student, null, "personal_information", "low", alertExcerpt(assessment, text));
  }
  if (result.withheld) flags.push("answer_withheld");
  log(result.fallback ? "fallback" : "ok", result.provider, result.model);
  return { reply: `${prefix.join(" ")}${result.reply}`.trim(), level: hint ? 2 : 1, helpsLeft };
}

/**
 * Open or close coaching on an assignment, and set how far it may go. Only
 * the teacher of the class may do it, and nothing is sent to a provider.
 */
export function setStarterLevel(teacher: User, assignmentId: string, level: number): { level: number } {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can change coaching on an assignment.");
  }
  if (level !== 0 && level !== 1 && level !== 2) {
    throw new AiFeatureError("invalid", "Choose coaching off, a guiding question, or a question and hint.");
  }
  const result = getDb()
    .prepare(
      "UPDATE assignments SET starter_level = ? WHERE id = ? AND class_id IN (SELECT id FROM classes WHERE teacher_id = ?)",
    )
    .run(level, assignmentId, teacher.id);
  if (result.changes === 0) throw new AiFeatureError("not_found", "Assignment not found.");
  return { level };
}

/**
 * One AI literacy lesson in the student's language. Nothing is stored, and
 * the lesson's check is still marked against the original lesson.
 */
export async function translateLesson(student: User, lessonId: string, locale: Locale) {
  if (student.role !== "student") {
    throw new AiFeatureError("forbidden", "Only a student can translate a lesson.");
  }
  const lesson = getLesson(lessonId);
  if (!lesson) throw new AiFeatureError("not_found", "Lesson not found.");
  if (locale === "en") {
    return {
      data: {
        title: lesson.title,
        body: lesson.body,
        question: lesson.check.question,
        options: lesson.check.options,
        available: true,
      },
      provider: "none",
      model: "original",
      fallback: false,
    };
  }
  const result = await runFeature("lesson_translate", {
    lessonId: lesson.id,
    title: lesson.title,
    body: lesson.body,
    question: lesson.check.question,
    options: lesson.check.options,
    targetLocale: locale,
  });
  // The check is marked by position, so a translation with a different number of options cannot be
  // used: the English lesson is shown instead, as when there is no translation at all.
  const usable = result.data.options.length === lesson.check.options.length;
  const data = usable ? result.data : { ...result.data, available: false };
  return audited(student, "lesson_translate", usable ? result : { ...result, data, fallback: true }, lesson.id);
}
