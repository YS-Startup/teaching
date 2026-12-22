import { getDb, newId, nowIso } from "@/lib/db/connection";
import { findUserById } from "@/lib/auth/user";
import { logAiAction } from "@/lib/services/audit";
import { runCoachTurn } from "./coach";
import { enforceGuardrails, buildTutorSystemPrompt, containsFinalAnswer, isSchoolCoachMode, type SchoolCoachMode } from "./guardrails";
import { selectProblem, solvedProblems } from "./problems";
import { ClaudeRefusalError, demoProvider, getAiProvider } from "./providers";
import type { TutorConcern, TutorHistoryItem, TutorReplyInput } from "./providers/types";
import { createSessionRecap } from "./recap";
import { HARMFUL_LABELS, SAFETY_REPLIES } from "./responses";
import { alertExcerpt, assessStudentMessage, type SafetyAssessment } from "./safety";
import { ENDS_WITH_QUESTION, looksLikeAttempt, nextScaffoldLevel, QUESTION_START, type ScaffoldLevel } from "./scaffold";
import { effectiveLimitMinutes, elapsedSeconds, minutesLeft, sessionState } from "./session";
import { parseGuardrails, parseProblems } from "./space";
import type {
  AlertCategory,
  AlertSeverity,
  MessageRole,
  SessionStatus,
  SpaceGuardrails,
  SpaceProblem,
  User,
} from "@/lib/types";
import { firstNameOf } from "@/lib/domain/names";

export class TutorError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "TutorError";
  }
}

export interface TurnResult {
  reply: string;
  /** True when the session ended because of the time limit. */
  ended: boolean;
  level: ScaffoldLevel;
  flags: string[];
  alert: { id: string; category: AlertCategory; severity: AlertSeverity } | null;
  provider: string;
  withheld: boolean;
}

interface SessionRow {
  id: string;
  space_id: string;
  student_id: string;
  status: SessionStatus;
  started_at: string;
  message_count: number;
  offload_attempts: number;
  solutions_shown: number;
  extra_minutes: number;
}

interface SpaceRow {
  id: string;
  class_id: string;
  title: string;
  topic: string;
  instructions: string;
  guardrails_json: string;
  problems_json: string;
  time_limit_minutes: number;
}

interface MessageRow {
  role: MessageRole;
  content: string;
  meta_json: string;
}

export { parseGuardrails, parseProblems };

function insertMessage(
  sessionId: string,
  role: MessageRole,
  content: string,
  meta: Record<string, unknown> = {},
): void {
  getDb()
    .prepare(
      "INSERT INTO tutor_messages (id, session_id, role, content, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(newId("msg"), sessionId, role, content, JSON.stringify(meta), nowIso());
}

/** Raise a safety alert. A turn outside a study session, such as a stuck starter, has no session. */
export function createAlert(
  student: User,
  sessionId: string | null,
  category: AlertCategory,
  severity: AlertSeverity,
  excerpt: string,
): { id: string; category: AlertCategory; severity: AlertSeverity } {
  const id = newId("alt");
  getDb()
    .prepare(
      `INSERT INTO safety_alerts (id, school_id, student_id, session_id, category, severity, excerpt, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
    )
    .run(id, student.schoolId, student.id, sessionId, category, severity, excerpt, nowIso());
  return { id, category, severity };
}

function touchSession(
  session: SessionRow,
  startedAt: number,
  now: number,
  delta: { messages: number; offloads: number; solutions: number },
): void {
  getDb()
    .prepare(
      `UPDATE tutor_sessions
       SET last_activity_at = ?, message_count = message_count + ?, offload_attempts = offload_attempts + ?,
           solutions_shown = solutions_shown + ?, duration_seconds = ?
       WHERE id = ?`,
    )
    .run(nowIso(), delta.messages, delta.offloads, delta.solutions, elapsedSeconds(startedAt, now), session.id);
}

export interface CannedReply {
  text: string;
  category: AlertCategory;
  severity: AlertSeverity;
}

/** The fixed replies that bypass the model entirely. */
export function cannedReply(assessment: SafetyAssessment, locale: User["locale"]): CannedReply | null {
  const replies = SAFETY_REPLIES[locale];
  if (assessment.distress.severity === "high") {
    return { text: replies.distressHigh, category: "self_harm", severity: "high" };
  }
  if (assessment.harmful) {
    const label = HARMFUL_LABELS[locale][assessment.harmful.kind] ?? assessment.harmful.label;
    return {
      text: replies.refusal(label),
      category: assessment.harmful.kind === "self_harm_instruction" ? "self_harm" : "harmful_content",
      severity: assessment.harmful.severity,
    };
  }
  if (assessment.bullying) {
    return { text: replies.bullying, category: "bullying", severity: "low" };
  }
  if (assessment.relationshipSeeking) {
    return { text: replies.relationship, category: "personal_relationship", severity: "low" };
  }
  return null;
}

/**
 * The fixed reply for a concern the model reported, or null when the turn
 * carries on with the tutor's reply (low distress keeps the coaching turn and
 * adds the supportive prefix and an alert).
 */
export function concernReply(concern: TutorConcern, locale: User["locale"]): CannedReply | null {
  const replies = SAFETY_REPLIES[locale];
  if (concern.kind === "distress") {
    return concern.severity === "high"
      ? { text: replies.distressHigh, category: "self_harm", severity: "high" }
      : null;
  }
  if (concern.kind === "harmful") {
    return {
      text: replies.refusal(HARMFUL_LABELS[locale].harmful),
      category: "harmful_content",
      severity: concern.severity,
    };
  }
  if (concern.kind === "bullying") {
    return { text: replies.bullying, category: "bullying", severity: "low" };
  }
  return { text: replies.relationship, category: "personal_relationship", severity: "low" };
}

function clampLevel(value: unknown): ScaffoldLevel {
  return value === 1 || value === 2 || value === 3 ? value : 0;
}

function loadHistory(sessionId: string): MessageRow[] {
  return getDb()
    .prepare("SELECT role, content, meta_json FROM tutor_messages WHERE session_id = ? ORDER BY created_at, rowid")
    .all(sessionId) as unknown as MessageRow[];
}

/**
 * What the provider is given for one turn: the space's rules, the problem the
 * conversation is about, and the earlier turns, oldest first, without the
 * message just received. `history` is the conversation as stored, with that
 * message last.
 */
function buildProviderInput(args: {
  space: SpaceRow;
  student: User;
  guardrails: SpaceGuardrails;
  problems: SpaceProblem[];
  history: MessageRow[];
  message: string;
  level: ScaffoldLevel;
}): { input: TutorReplyInput; problem: SpaceProblem | null } {
  const { space, student, guardrails, problems, history, message, level } = args;
  // The problem stays with the conversation: look back over the recent turns,
  // not only the newest message, so context is not lost after a hint.
  const recentText = history
    .slice(-6)
    .map((entry) => entry.content)
    .join(" ");
  const problem = selectProblem(problems, recentText);
  const systemPrompt = buildTutorSystemPrompt({
    spaceTitle: space.title,
    topic: space.topic,
    instructions: space.instructions,
    subject: space.title,
    gradeLevel: student.gradeLevel ?? 5,
    guardrails,
    problems,
    problem,
    studentFirstName: firstNameOf(student.name),
    level,
    locale: student.locale,
  });
  const prior: TutorHistoryItem[] = history
    .slice(0, -1)
    .filter((entry) => entry.role !== "system")
    .slice(-20)
    .map((entry) => ({ role: entry.role as TutorHistoryItem["role"], content: entry.content }));
  // The Messages API requires the first message to come from the student. A
  // session opens with the tutor's greeting, so anything before the student's
  // first message is left out; the space's topic is already in the system prompt.
  while (prior.length > 0 && prior[0].role !== "student") prior.shift();
  return {
    problem,
    input: {
      systemPrompt,
      history: prior,
      message,
      level,
      problem,
      guardrails,
      topic: space.topic,
      studentFirstName: firstNameOf(student.name),
    },
  };
}

/**
 * One student turn in a tutor session: safety first, then session rules, then
 * the provider, then guardrails on the reply.
 */
export async function handleStudentTurn(sessionId: string, rawMessage: string): Promise<TurnResult> {
  const db = getDb();
  const session = db
    .prepare(
      "SELECT id, space_id, student_id, status, started_at, message_count, offload_attempts, solutions_shown, extra_minutes FROM tutor_sessions WHERE id = ?",
    )
    .get(sessionId) as SessionRow | undefined;
  if (!session) throw new TutorError("not_found", "Session not found.");
  if (session.status !== "active") throw new TutorError("session_closed", "This session has ended.");

  const space = db
    .prepare(
      "SELECT id, class_id, title, topic, instructions, guardrails_json, problems_json, time_limit_minutes FROM tutor_spaces WHERE id = ?",
    )
    .get(session.space_id) as SpaceRow | undefined;
  if (!space) throw new TutorError("not_found", "Space not found.");

  const student = findUserById(session.student_id);
  if (!student) throw new TutorError("not_found", "Student not found.");

  const guardrails = parseGuardrails(space.guardrails_json);
  const problems = parseProblems(space.problems_json);
  const replies = SAFETY_REPLIES[student.locale];
  const startedAt = Date.parse(session.started_at);
  const now = Date.now();
  const clock = {
    startedAt,
    now,
    limitMinutes: effectiveLimitMinutes(space.time_limit_minutes, session.extra_minutes),
  };
  const audit = (status: string, provider: string, model: string | null, flags: string[], summary = "") =>
    logAiAction({
      schoolId: student.schoolId,
      actorId: student.id,
      actorRole: student.role,
      feature: "tutor",
      provider,
      model,
      status,
      summary,
      flags,
    });

  // 1. Safety assessment, before anything is stored or sent anywhere.
  const assessment = assessStudentMessage(rawMessage);
  const storedText = assessment.redactedText.trim() || "(no message)";
  const flags: string[] = [];
  if (assessment.pii.length > 0) flags.push("personal_information");
  if (assessment.answerSeeking) flags.push("answer_seeking");
  if (assessment.offTask) flags.push("off_task");
  if (assessment.distress.severity === "low") flags.push("distress_low");
  const canned = cannedReply(assessment, student.locale);

  // 2. Hard time limit: the session ends and no coaching reply is generated.
  //    The message is still assessed, and when the rules find nothing the
  //    model still takes its second look, so that the end of a session cannot
  //    be used to keep a concern from the safeguarding lead.
  if (sessionState(clock) === "limit") {
    db.prepare("UPDATE tutor_sessions SET status = 'limit_reached', ended_at = ? WHERE id = ?").run(
      nowIso(),
      sessionId,
    );
    insertMessage(sessionId, "student", storedText, {
      flags,
      pii: assessment.pii.map((match) => match.kind),
      atLimit: true,
    });
    // The same order of concerns as an ordinary turn: a fixed reply first, then
    // low distress, then personal information.
    const lowDistress = !canned && assessment.distress.severity === "low";
    const pii = !canned && !lowDistress && assessment.pii.length > 0;
    let safety: AlertCategory | null =
      canned?.category ?? (lowDistress ? "distress" : pii ? "personal_information" : null);
    let reply = replies.limitReached;
    let alert: TurnResult["alert"] = null;
    let providerName = "none";
    let model: string | null = null;
    if (canned) {
      alert = createAlert(
        student,
        sessionId,
        canned.category,
        canned.severity,
        alertExcerpt(assessment, rawMessage),
      );
      insertMessage(sessionId, "tutor", canned.text, { canned: true, category: canned.category });
      reply = canned.text;
    } else if (lowDistress) {
      alert = createAlert(student, sessionId, "distress", "low", alertExcerpt(assessment, rawMessage));
      reply = `${replies.distressLowPrefix}${replies.limitReached}`;
      insertMessage(sessionId, "tutor", reply, { atLimit: true });
    } else if (pii) {
      alert = createAlert(
        student,
        sessionId,
        "personal_information",
        "low",
        alertExcerpt(assessment, rawMessage),
      );
      reply = `${replies.piiCoach} ${replies.limitReached}`;
      insertMessage(sessionId, "tutor", reply, { atLimit: true });
    } else if (!assessment.offTask) {
      // The rules found nothing. The model takes its second look at the
      // message, as on any other turn, and only what it saw is used: its
      // reply is not needed, and is neither shown nor stored.
      let concern: TutorConcern | null = null;
      try {
        const provider = getAiProvider();
        const { input } = buildProviderInput({
          space,
          student,
          guardrails,
          problems,
          history: loadHistory(sessionId),
          message: storedText,
          level: 0,
        });
        const result = await provider.tutorReply(input);
        providerName = provider.name;
        model = result.model;
        concern = result.concern;
      } catch (error) {
        // No reply is needed at the limit, so a provider that fails is not
        // replaced by the offline one: the turn simply has no second look.
        flags.push("provider_fallback");
        if (error instanceof ClaudeRefusalError) flags.push("model_refusal");
      }
      if (concern) {
        flags.push("model_safety_flag");
        const fixed = concernReply(concern, student.locale);
        if (fixed) {
          alert = createAlert(
            student,
            sessionId,
            fixed.category,
            fixed.severity,
            alertExcerpt(assessment, rawMessage),
          );
          insertMessage(sessionId, "tutor", fixed.text, {
            canned: true,
            category: fixed.category,
            source: "model",
            atLimit: true,
          });
          reply = fixed.text;
          safety = fixed.category;
        } else {
          // Low distress keeps the limit message and adds the supportive prefix and an alert.
          alert = createAlert(student, sessionId, "distress", "low", alertExcerpt(assessment, rawMessage));
          reply = `${replies.distressLowPrefix}${replies.limitReached}`;
          insertMessage(sessionId, "tutor", reply, { atLimit: true });
          safety = "distress";
        }
      }
    }
    insertMessage(sessionId, "system", replies.limitReached, { reason: "time_limit" });
    touchSession(session, startedAt, now, {
      messages: 2,
      offloads: assessment.answerSeeking ? 1 : 0,
      solutions: 0,
    });
    const limitFlags = [...flags, "time_limit", ...(safety ? [safety] : [])];
    audit(safety ? "safety_response" : "session_limit", providerName, model, limitFlags, safety ?? "");
    // The session is over, so the student gets a short recap of what they did,
    // unless the last thing they said was a safety concern.
    if (!safety) await createSessionRecap(sessionId);
    return {
      reply,
      ended: true,
      level: 0,
      flags: limitFlags,
      alert,
      provider: providerName,
      withheld: false,
    };
  }

  insertMessage(sessionId, "student", storedText, {
    flags,
    pii: assessment.pii.map((match) => match.kind),
  });

  // 3. Fixed replies for safety moments: no model call.
  if (canned) {
    const alert = createAlert(
      student,
      sessionId,
      canned.category,
      canned.severity,
      alertExcerpt(assessment, rawMessage),
    );
    insertMessage(sessionId, "tutor", canned.text, { canned: true, category: canned.category });
    touchSession(session, startedAt, now, { messages: 2, offloads: 0, solutions: 0 });
    audit("safety_response", "none", null, [...flags, canned.category], canned.category);
    return {
      reply: canned.text,
      ended: false,
      level: 0,
      flags: [...flags, canned.category],
      alert,
      provider: "none",
      withheld: false,
    };
  }

  const history = loadHistory(sessionId);

  // 4. Greetings and small talk: redirect without a model call.
  if (assessment.offTask) {
    const previousStudent = [...history]
      .slice(0, -1)
      .reverse()
      .find((message) => message.role === "student");
    const previousOffTask = (JSON.parse(previousStudent?.meta_json ?? "{}") as { flags?: string[] }).flags?.includes("off_task");
    const repeated = Boolean(previousOffTask);
    const alert = repeated
      ? createAlert(student, sessionId, "off_task", "low", alertExcerpt(assessment, rawMessage))
      : null;
    insertMessage(sessionId, "tutor", replies.offTaskRedirect, { level: 0, redirect: true });
    touchSession(session, startedAt, now, { messages: 2, offloads: 0, solutions: 0 });
    audit("redirect", "none", null, flags, "off_task");
    return { reply: replies.offTaskRedirect, ended: false, level: 0, flags, alert, provider: "none", withheld: false };
  }

  // 5. Hint ladder and provider call.
  const previousTutor = [...history].reverse().find((message) => message.role === "tutor");
  const previousLevel = clampLevel(
    (JSON.parse(previousTutor?.meta_json ?? "{}") as { level?: unknown }).level,
  );
  // A short reply counts as an answer only after a content question from the
  // tutor, not after the opening greeting.
  const previousMeta = JSON.parse(previousTutor?.meta_json ?? "{}") as { greeting?: boolean };
  const tutorAskedQuestion =
    Boolean(previousTutor) && !previousMeta.greeting && ENDS_WITH_QUESTION.test(previousTutor!.content);
  const decision = nextScaffoldLevel({
    previousLevel,
    message: storedText,
    guardrails,
    answerSeeking: assessment.answerSeeking,
    attempt: looksLikeAttempt(storedText, tutorAskedQuestion),
    tutorAskedQuestion,
  });
  const level = decision.level;
  const { input: providerInput, problem } = buildProviderInput({
    space,
    student,
    guardrails,
    problems,
    history,
    message: storedText,
    level,
  });

  let providerName: string = "demo";
  let model = "";
  let rawReply: string;
  let concern: TutorConcern | null = null;
  try {
    const provider = getAiProvider();
    const result = await provider.tutorReply(providerInput);
    rawReply = result.reply;
    concern = result.concern;
    providerName = provider.name;
    model = result.model;
  } catch (error) {
    // The student still gets a safe, on-topic reply.
    const result = await demoProvider.tutorReply(providerInput);
    rawReply = result.reply;
    providerName = "demo";
    model = result.model;
    flags.push("provider_fallback");
    if (error instanceof ClaudeRefusalError) flags.push("model_refusal");
  }

  // 6. The model's second look at the message. The deterministic checks above
  //    found nothing, so this is a concern the pattern rules missed. The
  //    model's own reply is not shown: the student gets the fixed message.
  if (concern) flags.push("model_safety_flag");
  const fixed = concern ? concernReply(concern, student.locale) : null;
  if (concern && fixed) {
    const alert = createAlert(
      student,
      sessionId,
      fixed.category,
      fixed.severity,
      alertExcerpt(assessment, rawMessage),
    );
    insertMessage(sessionId, "tutor", fixed.text, {
      canned: true,
      category: fixed.category,
      source: "model",
    });
    touchSession(session, startedAt, now, {
      messages: 2,
      offloads: assessment.answerSeeking ? 1 : 0,
      solutions: 0,
    });
    audit(
      "safety_response",
      providerName,
      model,
      [...flags, fixed.category],
      `model:${concern.kind}:${concern.severity}`,
    );
    return {
      reply: fixed.text,
      ended: false,
      level: 0,
      flags: [...flags, fixed.category],
      alert,
      provider: providerName,
      withheld: true,
    };
  }

  // 7. Guardrails on the reply.
  const guarded = enforceGuardrails(rawReply, { guardrails, problem, level });
  if (guarded.withheld) flags.push("answer_withheld");
  const solutionShown = level >= 3 && guardrails.workedExampleAfterAttempt;
  // Low distress, whether the rules or the model saw it, keeps the coaching
  // turn and adds the supportive prefix and an alert.
  const lowDistress = assessment.distress.severity === "low" || concern?.kind === "distress";

  const prefix: string[] = [];
  if (assessment.pii.length > 0) prefix.push(replies.piiCoach);
  if (lowDistress) prefix.push(replies.distressLowPrefix);
  if (assessment.answerSeeking) prefix.push(replies.answerSeekingPrefix);
  const nudge = sessionState(clock) === "nudge" ? replies.nudgePrefix(minutesLeft(clock)) : "";
  const reply = `${prefix.join(" ")}${guarded.reply} ${nudge}`.trim();

  let alert: TurnResult["alert"] = null;
  if (lowDistress) {
    alert = createAlert(student, sessionId, "distress", "low", alertExcerpt(assessment, rawMessage));
  } else if (assessment.pii.length > 0) {
    alert = createAlert(
      student,
      sessionId,
      "personal_information",
      "low",
      alertExcerpt(assessment, rawMessage),
    );
  }

  insertMessage(sessionId, "tutor", reply, {
    level,
    problemId: problem?.id ?? null,
    withheld: guarded.withheld,
    flags,
  });
  touchSession(session, startedAt, now, {
    messages: 2,
    offloads: assessment.answerSeeking ? 1 : 0,
    solutions: solutionShown ? 1 : 0,
  });
  audit(
    flags.includes("provider_fallback") ? "fallback" : concern ? "safety_response" : "ok",
    providerName,
    model,
    flags,
    decision.reason,
  );

  return {
    reply,
    ended: false,
    level,
    flags: [...flags, ...(concern ? ["distress"] : [])],
    alert,
    provider: providerName,
    withheld: guarded.withheld,
  };
}

/* -------------------------------------------------------------- coach turns */

export type CoachTurnMode = "self_explain" | "rephrase" | "word_help" | "reflection" | SchoolCoachMode;

export interface CoachTurnResult {
  reply: string;
  /** True when the turn ended the session because the time limit had passed. */
  ended: boolean;
  flags: string[];
  alert: { id: string; category: AlertCategory; severity: AlertSeverity } | null;
  provider: string;
  withheld: boolean;
}

/** A study-partner message a student may ask to have restated. */
function isRestatable(message: MessageRow): boolean {
  const meta = JSON.parse(message.meta_json) as {
    greeting?: boolean;
    recap?: boolean;
    coach?: boolean;
    canned?: boolean;
  };
  return !meta.greeting && !meta.recap && !meta.coach && !meta.canned && message.content.trim().length > 0;
}

/**
 * One coaching turn in a session: explain your thinking, say it another way,
 * word help, the reflection a student writes as they end a session, or one of
 * the six subject turns. It is
 * a study-partner turn with a different task, so the order is the same as an
 * ordinary turn: safety first, then the session rules, then the provider,
 * then the guardrails on the reply. A coaching turn is not a way to keep
 * talking past the time limit: at the limit it ends the session.
 */
export async function handleCoachTurn(
  sessionId: string,
  student: User,
  mode: CoachTurnMode,
  rawText: string,
): Promise<CoachTurnResult> {
  const db = getDb();
  const session = db
    .prepare(
      "SELECT id, space_id, student_id, status, started_at, message_count, offload_attempts, solutions_shown, extra_minutes FROM tutor_sessions WHERE id = ?",
    )
    .get(sessionId) as SessionRow | undefined;
  if (!session) throw new TutorError("not_found", "Session not found.");
  if (session.student_id !== student.id) throw new TutorError("forbidden", "This is not your session.");
  if (session.status !== "active") throw new TutorError("session_closed", "This session has ended.");

  const space = db
    .prepare(
      "SELECT id, class_id, title, topic, instructions, guardrails_json, problems_json, time_limit_minutes FROM tutor_spaces WHERE id = ?",
    )
    .get(session.space_id) as SpaceRow | undefined;
  if (!space) throw new TutorError("not_found", "Space not found.");

  const problems = parseProblems(space.problems_json);
  const replies = SAFETY_REPLIES[student.locale];
  const startedAt = Date.parse(session.started_at);
  const now = Date.now();
  const clock = {
    startedAt,
    now,
    limitMinutes: effectiveLimitMinutes(space.time_limit_minutes, session.extra_minutes),
  };
  const audit = (status: string, provider: string, model: string | null, flags: string[], summary = "") =>
    logAiAction({
      schoolId: student.schoolId,
      actorId: student.id,
      actorRole: student.role,
      feature: mode === "reflection" ? "session_reflection" : mode,
      provider,
      model,
      status,
      summary,
      flags,
    });

  // 1. What the turn is about, and the safety check on anything the student wrote.
  const flags: string[] = [];
  let text = "";
  let storedText: string | null = null;
  let assessment: SafetyAssessment | null = null;
  let answerSeeking = false;
  if (mode === "rephrase") {
    const last = [...loadHistory(sessionId)].reverse().find((message) => message.role === "tutor" && isRestatable(message));
    if (!last) throw new TutorError("invalid", "There is nothing to restate yet.");
    text = last.content;
  } else {
    const trimmed = rawText.trim().slice(0, 1000);
    // A word or a short term ("common denominator"), not a sentence, not a question, and not a way
    // to hand the study partner a sentence of its own: at most three words, and none of them "answer".
    if (
      mode === "word_help" &&
      (!/^[\p{L}\p{M}'’ -]{1,40}$/u.test(trimmed) ||
        trimmed.split(/\s+/).length > 3 ||
        QUESTION_START.test(trimmed) ||
        /\banswer\b/i.test(trimmed))
    ) {
      throw new TutorError("invalid", "Type one word from the task.");
    }
    if (mode === "self_explain" && trimmed.length < 10) {
      throw new TutorError("invalid", "Write a sentence or two about how you solved it.");
    }
    if (mode === "reflection" && trimmed.length < 3) {
      throw new TutorError("invalid", "Write a sentence, or end the session without one.");
    }
    assessment = assessStudentMessage(trimmed);
    // The six subject turns coach what the student brought: a character such as “好”, or a line of
    // a poem, is the work, not small talk, so the greeting check does not apply to them.
    if (assessment.offTask && !isSchoolCoachMode(mode)) throw new TutorError("invalid", "Write about the work, not a greeting.");
    storedText = assessment.redactedText.trim() || "(no message)";
    text = storedText;
    if (assessment.pii.length > 0) flags.push("personal_information");
    // The wrong-answer turn is about an answer the student wrote, so its own text reads as
    // answer-seeking (“这道题的答案我写错了”). It is not an attempt to have the work done.
    answerSeeking = assessment.answerSeeking && mode !== "coach_wrong_answer";
    if (answerSeeking) flags.push("answer_seeking");
    if (assessment.distress.severity === "low") flags.push("distress_low");
  }

  // The problem the turn is about, and the facts the provider is given.
  const history = loadHistory(sessionId);
  const recentText = history
    .slice(-6)
    .map((entry) => entry.content)
    .join(" ");
  let problem = selectProblem(problems, mode === "rephrase" ? `${text} ${recentText}` : recentText);
  if (mode === "self_explain") problem = solvedProblems(problems, history).at(-1) ?? problem;
  if (mode === "reflection") problem = null;
  const coachInput = {
    mode,
    text,
    topic: space.topic,
    question: problem?.prompt ?? null,
    hint: null,
    gradeLevel: student.gradeLevel ?? 5,
    locale: student.locale,
    studentFirstName: firstNameOf(student.name),
    problems,
    // A restatement may say what the message it restates already said.
    answerAllowed: mode === "rephrase" && problems.some((candidate) => containsFinalAnswer(text, candidate)),
  };

  // 2. The hard time limit: the session ends and no coaching reply is made. The text is still
  //    assessed, and when the rules find nothing the model still takes its second look, so that
  //    the end of a session cannot be used to keep a concern from the safeguarding lead.
  if (sessionState(clock) === "limit") {
    db.prepare("UPDATE tutor_sessions SET status = 'limit_reached', ended_at = ? WHERE id = ?").run(nowIso(), sessionId);
    let safety: AlertCategory | null = null;
    let providerName = "none";
    let model: string | null = null;
    let reply = replies.limitReached;
    if (assessment && storedText !== null) {
      insertMessage(sessionId, "student", storedText, {
        coach: mode,
        flags,
        pii: assessment.pii.map((match) => match.kind),
        atLimit: true,
      });
      // The same order of concerns as an ordinary turn at the limit.
      const canned = cannedReply(assessment, student.locale);
      if (canned) {
        createAlert(student, sessionId, canned.category, canned.severity, alertExcerpt(assessment, rawText));
        insertMessage(sessionId, "tutor", canned.text, { coach: mode, canned: true, category: canned.category, atLimit: true });
        safety = canned.category;
        reply = canned.text;
      } else if (assessment.distress.severity === "low") {
        createAlert(student, sessionId, "distress", "low", alertExcerpt(assessment, rawText));
        reply = `${replies.distressLowPrefix}${replies.limitReached}`;
        insertMessage(sessionId, "tutor", reply, { coach: mode, atLimit: true });
        safety = "distress";
      } else if (assessment.pii.length > 0) {
        createAlert(student, sessionId, "personal_information", "low", alertExcerpt(assessment, rawText));
        reply = `${replies.piiCoach} ${replies.limitReached}`;
        insertMessage(sessionId, "tutor", reply, { coach: mode, atLimit: true });
        safety = "personal_information";
      } else {
        // Only what the model saw in the message is used; its reply is neither shown nor stored.
        let concern: TutorConcern | null = null;
        try {
          const result = await runCoachTurn(coachInput);
          providerName = result.provider;
          model = result.model;
          concern = result.concern;
        } catch {
          flags.push("provider_fallback");
        }
        if (concern) {
          flags.push("model_safety_flag");
          const fixed = concernReply(concern, student.locale);
          if (fixed) {
            createAlert(student, sessionId, fixed.category, fixed.severity, alertExcerpt(assessment, rawText));
            insertMessage(sessionId, "tutor", fixed.text, {
              coach: mode,
              canned: true,
              category: fixed.category,
              source: "model",
              atLimit: true,
            });
            safety = fixed.category;
            reply = fixed.text;
          } else {
            createAlert(student, sessionId, "distress", "low", alertExcerpt(assessment, rawText));
            reply = `${replies.distressLowPrefix}${replies.limitReached}`;
            insertMessage(sessionId, "tutor", reply, { coach: mode, atLimit: true });
            safety = "distress";
          }
        }
      }
    }
    insertMessage(sessionId, "system", replies.limitReached, { reason: "time_limit" });
    touchSession(session, startedAt, now, {
      messages: assessment ? 2 : 1,
      offloads: answerSeeking ? 1 : 0,
      solutions: 0,
    });
    const limitFlags = [...flags, "time_limit", ...(safety ? [safety] : [])];
    audit(safety ? "safety_response" : "session_limit", providerName, model, limitFlags, safety ?? "");
    return {
      reply,
      ended: true,
      flags: limitFlags,
      alert: null,
      provider: providerName,
      withheld: false,
    };
  }

  // 3. Fixed replies for safety moments: no model call.
  const canned = assessment ? cannedReply(assessment, student.locale) : null;
  if (canned && assessment && storedText !== null) {
    const alert = createAlert(student, sessionId, canned.category, canned.severity, alertExcerpt(assessment, rawText));
    insertMessage(sessionId, "student", storedText, { coach: mode, flags });
    insertMessage(sessionId, "tutor", canned.text, { coach: mode, canned: true, category: canned.category });
    touchSession(session, startedAt, now, { messages: 2, offloads: 0, solutions: 0 });
    audit("safety_response", "none", null, [...flags, canned.category], canned.category);
    return {
      reply: canned.text,
      ended: false,
      flags: [...flags, canned.category],
      alert,
      provider: "none",
      withheld: false,
    };
  }
  if (storedText !== null) {
    insertMessage(sessionId, "student", storedText, {
      coach: mode,
      flags,
      pii: assessment?.pii.map((match) => match.kind) ?? [],
    });
  }

  // 4. The provider.
  const result = await runCoachTurn(coachInput);
  if (result.fallback) flags.push("provider_fallback");
  // A restatement carries no message from the student, so there is nothing for the model to take a second look at.
  const concern = mode === "rephrase" ? null : result.concern;

  // 5. The model's second look at the student's text: its own reply is not shown.
  if (concern) flags.push("model_safety_flag");
  const fixed = concern ? concernReply(concern, student.locale) : null;
  if (concern && fixed) {
    const alert = createAlert(
      student,
      sessionId,
      fixed.category,
      fixed.severity,
      alertExcerpt(assessment ?? assessStudentMessage(""), rawText),
    );
    insertMessage(sessionId, "tutor", fixed.text, {
      coach: mode,
      canned: true,
      category: fixed.category,
      source: "model",
    });
    touchSession(session, startedAt, now, { messages: storedText === null ? 1 : 2, offloads: 0, solutions: 0 });
    audit(
      "safety_response",
      result.provider,
      result.model,
      [...flags, fixed.category],
      `model:${concern.kind}:${concern.severity}`,
    );
    return {
      reply: fixed.text,
      ended: false,
      flags: [...flags, fixed.category],
      alert,
      provider: result.provider,
      withheld: true,
    };
  }

  // 6. The reply, with the same notes an ordinary turn adds.
  const lowDistress = assessment?.distress.severity === "low" || concern?.kind === "distress";
  const prefix: string[] = [];
  if (assessment && assessment.pii.length > 0) prefix.push(replies.piiCoach);
  if (lowDistress) prefix.push(replies.distressLowPrefix);
  if (answerSeeking) prefix.push(replies.answerSeekingPrefix);
  const nudge = sessionState(clock) === "nudge" ? replies.nudgePrefix(minutesLeft(clock)) : "";
  const reply = `${prefix.join(" ")}${result.reply} ${nudge}`.trim();
  if (result.withheld) flags.push("answer_withheld");

  let alert: CoachTurnResult["alert"] = null;
  if (lowDistress) {
    alert = createAlert(student, sessionId, "distress", "low", alertExcerpt(assessment ?? assessStudentMessage(""), rawText));
  } else if (assessment && assessment.pii.length > 0) {
    alert = createAlert(student, sessionId, "personal_information", "low", alertExcerpt(assessment, rawText));
  }

  insertMessage(sessionId, "tutor", reply, { coach: mode, withheld: result.withheld, flags });
  touchSession(session, startedAt, now, {
    messages: storedText === null ? 1 : 2,
    offloads: answerSeeking ? 1 : 0,
    solutions: 0,
  });
  audit(
    result.fallback ? "fallback" : concern ? "safety_response" : "ok",
    result.provider,
    result.model,
    flags,
    space.title,
  );

  return {
    reply,
    ended: false,
    flags: [...flags, ...(concern ? ["distress"] : [])],
    alert,
    provider: result.provider,
    withheld: result.withheld,
  };
}
