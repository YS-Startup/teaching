import { getDb, newId, nowIso } from "@/lib/db/connection";
import { findUserById } from "@/lib/auth/user";
import { logAiAction } from "@/lib/services/audit";
import { enforceGuardrails, buildTutorSystemPrompt } from "./guardrails";
import { selectProblem } from "./problems";
import { ClaudeRefusalError, demoProvider, getAiProvider } from "./providers";
import type { TutorHistoryItem } from "./providers/types";
import { HARMFUL_LABELS, SAFETY_REPLIES } from "./responses";
import { alertExcerpt, assessStudentMessage, type SafetyAssessment } from "./safety";
import { ENDS_WITH_QUESTION, looksLikeAttempt, nextScaffoldLevel, type ScaffoldLevel } from "./scaffold";
import { effectiveLimitMinutes, elapsedSeconds, minutesLeft, sessionState } from "./session";
import type {
  AlertCategory,
  AlertSeverity,
  MessageRole,
  SessionStatus,
  SpaceGuardrails,
  SpaceProblem,
  User,
} from "@/lib/types";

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

export function parseGuardrails(json: string): SpaceGuardrails {
  const raw = JSON.parse(json) as Partial<SpaceGuardrails>;
  return {
    noDirectAnswers: raw.noDirectAnswers ?? true,
    workedExampleAfterAttempt: raw.workedExampleAfterAttempt ?? false,
    maxHintLevel: raw.maxHintLevel === 1 || raw.maxHintLevel === 2 ? raw.maxHintLevel : 3,
  };
}

export function parseProblems(json: string): SpaceProblem[] {
  const raw = JSON.parse(json) as unknown;
  return Array.isArray(raw) ? (raw as SpaceProblem[]) : [];
}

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

function createAlert(
  student: User,
  sessionId: string,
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

interface CannedReply {
  text: string;
  category: AlertCategory;
  severity: AlertSeverity;
}

/** The fixed replies that bypass the model entirely. */
function cannedReply(assessment: SafetyAssessment, locale: User["locale"]): CannedReply | null {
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

function clampLevel(value: unknown): ScaffoldLevel {
  return value === 1 || value === 2 || value === 3 ? value : 0;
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

  // 1. Hard time limit: the session ends and no reply is generated.
  if (sessionState(clock) === "limit") {
    db.prepare(
      "UPDATE tutor_sessions SET status = 'limit_reached', ended_at = ?, last_activity_at = ?, duration_seconds = ? WHERE id = ?",
    ).run(nowIso(), nowIso(), elapsedSeconds(startedAt, now), sessionId);
    insertMessage(sessionId, "system", replies.limitReached, { reason: "time_limit" });
    audit("session_limit", "none", null, ["time_limit"]);
    return {
      reply: replies.limitReached,
      ended: true,
      level: 0,
      flags: ["time_limit"],
      alert: null,
      provider: "none",
      withheld: false,
    };
  }

  // 2. Safety assessment, before anything is stored or sent anywhere.
  const assessment = assessStudentMessage(rawMessage);
  const storedText = assessment.redactedText.trim() || "(no message)";
  const flags: string[] = [];
  if (assessment.pii.length > 0) flags.push("personal_information");
  if (assessment.answerSeeking) flags.push("answer_seeking");
  if (assessment.offTask) flags.push("off_task");
  if (assessment.distress.severity === "low") flags.push("distress_low");
  insertMessage(sessionId, "student", storedText, {
    flags,
    pii: assessment.pii.map((match) => match.kind),
  });

  // 3. Fixed replies for safety moments: no model call.
  const canned = cannedReply(assessment, student.locale);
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

  const history = db
    .prepare("SELECT role, content, meta_json FROM tutor_messages WHERE session_id = ? ORDER BY created_at, rowid")
    .all(sessionId) as unknown as MessageRow[];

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
  // The problem stays with the conversation: look back over the recent turns,
  // not only the newest message, so context is not lost after a hint.
  const recentText = history
    .slice(-6)
    .map((message) => message.content)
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
    studentFirstName: student.name.split(" ")[0],
    level,
    locale: student.locale,
  });
  const prior: TutorHistoryItem[] = history
    .slice(0, -1)
    .filter((message) => message.role !== "system")
    .slice(-20)
    .map((message) => ({ role: message.role as TutorHistoryItem["role"], content: message.content }));
  const providerInput = {
    systemPrompt,
    history: prior,
    message: storedText,
    level,
    problem,
    guardrails,
    topic: space.topic,
    studentFirstName: student.name.split(" ")[0],
  };

  let providerName: string = "demo";
  let model = "";
  let rawReply: string;
  try {
    const provider = getAiProvider();
    const result = await provider.tutorReply(providerInput);
    rawReply = result.reply;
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

  // 6. Guardrails on the reply.
  const guarded = enforceGuardrails(rawReply, { guardrails, problem, level });
  if (guarded.withheld) flags.push("answer_withheld");
  const solutionShown = level >= 3 && guardrails.workedExampleAfterAttempt;

  const prefix: string[] = [];
  if (assessment.pii.length > 0) prefix.push(replies.piiCoach);
  if (assessment.distress.severity === "low") prefix.push(replies.distressLowPrefix);
  if (assessment.answerSeeking) prefix.push(replies.answerSeekingPrefix);
  const nudge = sessionState(clock) === "nudge" ? replies.nudgePrefix(minutesLeft(clock)) : "";
  const reply = `${prefix.join(" ")}${guarded.reply} ${nudge}`.trim();

  let alert: TurnResult["alert"] = null;
  if (assessment.distress.severity === "low") {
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
  audit(flags.includes("provider_fallback") ? "fallback" : "ok", providerName, model, flags, decision.reason);

  return { reply, ended: false, level, flags, alert, provider: providerName, withheld: guarded.withheld };
}
