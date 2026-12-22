import { getDb } from "@/lib/db/connection";
import { findUserById } from "@/lib/auth/user";
import { solvedProblems } from "@/lib/ai/problems";
import { createSessionRecap } from "@/lib/ai/recap";
import { handleCoachTurn } from "@/lib/ai/tutor";
import { parseProblems } from "@/lib/ai/space";
import { saysStuck } from "@/lib/ai/scaffold";
import { draftSessionSummary } from "@/lib/ai/feature-tools";
import { canViewSession, endSession, getSessionRow, getSessionView, type SessionView } from "../tutor";
import type { User } from "@/lib/types";
import { AiFeatureError, audited } from "./core";
import { firstNameOf } from "@/lib/domain/names";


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
    studentFirstName: firstNameOf(view.studentName),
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


/**
 * End a session and, when it was still open, add the student's recap. The
 * recap is a coaching turn: it follows the tutor's rules and never states an
 * answer.
 *
 * A student may write one sentence about what they learned as they end. That
 * is a coaching turn too, so it runs while the session is still open and is
 * stored in the transcript before the recap. It is optional.
 */
export async function endSessionWithRecap(user: User, sessionId: string, reflection = ""): Promise<SessionView> {
  const row = getSessionRow(sessionId);
  if (!row) throw new AiFeatureError("not_found", "Session not found.");
  if (!canViewSession(user, row) || (user.role === "student" && row.student_id !== user.id)) {
    throw new AiFeatureError("forbidden", "You cannot end this session.");
  }
  const wasActive = row.status === "active";
  if (wasActive && user.role === "student" && reflection.trim()) {
    await handleCoachTurn(sessionId, user, "reflection", reflection);
  }
  endSession(sessionId, user);
  if (wasActive) await createSessionRecap(sessionId);
  return getSessionView(sessionId)!;
}
