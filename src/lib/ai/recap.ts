import { getDb, newId, nowIso } from "@/lib/db/connection";
import { findUserById } from "@/lib/auth/user";
import { logAiAction } from "@/lib/services/audit";
import { draftSessionRecap, type SessionRecap, type SessionRecapInput } from "./feature-tools";
import { containsFinalAnswer, sanitizeTutorReply } from "./guardrails";
import { selectProblem, solvedProblems } from "./problems";
import { demoProvider, DEMO_MODEL } from "./providers/demo";
import { looksLikeAttempt, saysStuck } from "./scaffold";
import { parseProblems } from "./space";
import type { MessageRole, SpaceProblem } from "@/lib/types";
import { firstNameOf } from "@/lib/domain/names";

/**
 * The recap a student gets when a study session ends: what they did and one
 * thing to try next time. It is coaching, so it follows the tutor's rules: no
 * claims of feelings, and no final answer for any problem in the space. A
 * recap that breaks either rule is replaced by the offline one, which is
 * built from the same facts.
 *
 * Runs once per session, after it has ended, and only when the student sent
 * at least two messages and the tutor's last reply was not a safety response.
 * Never throws: a session must still end cleanly when the provider fails.
 */

interface RecapRow {
  id: string;
  student_id: string;
  topic: string;
  problems_json: string;
  duration_seconds: number;
  offload_attempts: number;
}

interface MessageRow {
  role: MessageRole;
  content: string;
  meta_json: string;
}

const MIN_STUDENT_MESSAGES = 2;

/** The flags a tutor reply carries when the student's message raised a safety alert. */
const SAFETY_TURN_FLAGS = ["distress_low", "personal_information", "model_safety_flag"];

/** Was this tutor message the reply to a message that raised a safety alert? */
function isSafetyResponse(metaJson: string): boolean {
  const meta = JSON.parse(metaJson) as { canned?: unknown; flags?: unknown };
  if (meta.canned === true) return true;
  return (
    Array.isArray(meta.flags) &&
    meta.flags.some((flag) => typeof flag === "string" && SAFETY_TURN_FLAGS.includes(flag))
  );
}

function factsFor(row: RecapRow, problems: SpaceProblem[], messages: MessageRow[]): SessionRecapInput | null {
  const student = findUserById(row.student_id);
  if (!student) return null;
  const studentRows = messages.filter((message) => message.role === "student");
  if (studentRows.length < MIN_STUDENT_MESSAGES) return null;
  // One recap per session.
  const alreadyDone = messages.some(
    (message) => message.role === "tutor" && (JSON.parse(message.meta_json) as { recap?: boolean }).recap === true,
  );
  if (alreadyDone) return null;

  const solved = solvedProblems(problems, messages).map((problem) => problem.prompt);

  // A problem is "stuck" when the student said so while the conversation was
  // about it. The tutor's previous message usually names the problem.
  const stuck: string[] = [];
  messages.forEach((message, index) => {
    if (message.role !== "student" || !saysStuck(message.content)) return;
    const before = messages[index - 1]?.content ?? "";
    const problem = selectProblem(problems, `${before} ${message.content}`);
    if (problem && !solved.includes(problem.prompt) && !stuck.includes(problem.prompt)) {
      stuck.push(problem.prompt);
    }
  });

  return {
    studentFirstName: firstNameOf(student.name),
    topic: row.topic,
    gradeLevel: student.gradeLevel ?? 5,
    locale: student.locale,
    durationMinutes: Math.max(1, Math.round(row.duration_seconds / 60)),
    studentMessages: studentRows.length,
    attempts: studentRows.filter((message) => looksLikeAttempt(message.content)).length,
    offloadAttempts: row.offload_attempts,
    solved,
    stuck,
  };
}

function leaksAnswer(recap: SessionRecap, problems: SpaceProblem[]): boolean {
  const text = `${recap.did} ${recap.nextTime}`;
  return problems.some((problem) => containsFinalAnswer(text, problem));
}

interface SafeRecap {
  recap: SessionRecap;
  provider: string;
  model: string;
  fallback: boolean;
}

async function safeRecap(input: SessionRecapInput, problems: SpaceProblem[]): Promise<SafeRecap> {
  const result = await draftSessionRecap(input);
  const recap = { did: sanitizeTutorReply(result.data.did), nextTime: sanitizeTutorReply(result.data.nextTime) };
  if (!leaksAnswer(recap, problems)) {
    return { recap, provider: result.provider, model: result.model, fallback: result.fallback };
  }
  // The draft named an answer. The offline recap names the problems but never an answer.
  const offline = (await demoProvider.runTool("session_recap", { ...input })).data as SessionRecap;
  if (!leaksAnswer(offline, problems)) {
    return { recap: offline, provider: "demo", model: DEMO_MODEL, fallback: true };
  }
  // A problem's answer sits inside another problem's prompt: say nothing about the problems.
  const plain = (await demoProvider.runTool("session_recap", { ...input, solved: [], stuck: [] })).data as SessionRecap;
  return { recap: plain, provider: "demo", model: DEMO_MODEL, fallback: true };
}

/** Create the recap for an ended session and store it in the transcript. */
export async function createSessionRecap(sessionId: string): Promise<SessionRecap | null> {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT ts.id, ts.student_id, ts.duration_seconds, ts.offload_attempts, s.topic, s.problems_json
       FROM tutor_sessions ts JOIN tutor_spaces s ON s.id = ts.space_id WHERE ts.id = ?`,
    )
    .get(sessionId) as RecapRow | undefined;
  if (!row) return null;
  const messages = db
    .prepare("SELECT role, content, meta_json FROM tutor_messages WHERE session_id = ? ORDER BY created_at, rowid")
    .all(sessionId) as unknown as MessageRow[];
  // No recap straight after a safety response. When the last thing the tutor
  // said was a fixed safety message, or a reply that carried a safety note, a
  // coaching recap would read as if the concern had not been heard. A student
  // who carries on working afterwards still gets one.
  // An ordinary coaching turn after a safety response (a reflection, say) does not count as carrying on
  // with the work. A coaching turn that was itself a fixed safety message does.
  const lastTutor = messages
    .filter((message) => {
      if (message.role !== "tutor") return false;
      const meta = JSON.parse(message.meta_json) as { coach?: boolean; canned?: boolean };
      return !(meta.coach === true && meta.canned !== true);
    })
    .at(-1);
  if (lastTutor && isSafetyResponse(lastTutor.meta_json)) return null;
  const problems = parseProblems(row.problems_json);
  const input = factsFor(row, problems, messages);
  if (!input) return null;

  const student = findUserById(row.student_id)!;
  try {
    const { recap, provider, model, fallback } = await safeRecap(input, problems);
    const text = `${recap.did} ${recap.nextTime}`.trim();
    db.prepare(
      "INSERT INTO tutor_messages (id, session_id, role, content, meta_json, created_at) VALUES (?, ?, 'tutor', ?, ?, ?)",
    ).run(newId("msg"), sessionId, text, JSON.stringify({ recap: true, level: 0 }), nowIso());
    logAiAction({
      schoolId: student.schoolId,
      actorId: student.id,
      actorRole: student.role,
      feature: "session_recap",
      provider,
      model,
      status: fallback ? "fallback" : "ok",
      summary: row.topic,
    });
    return recap;
  } catch (error) {
    // The session has already ended; a missing recap must not turn into an error.
    console.error("[recap] could not create a session recap", error);
    return null;
  }
}
