import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { handleStudentTurn } from "@/lib/ai/tutor";
import { AiFeatureError } from "@/lib/services/ai";
import { getSessionRow, getSessionView, sendTeacherMessage } from "@/lib/services/tutor";

/**
 * Send a message into a session.
 * - A student message runs the full tutor pipeline and returns the reply.
 * - A teacher message is stored for the student to read.
 *
 * It goes through `aiRoute` because a student message is a model call: it counts against the
 * person's limit like every other one.
 */
export const POST = aiRoute<{ id: string }>(["student", "teacher"], async ({ user, params, body }) => {
  const content = text(body.content, 2000);
  if (!content) throw new AiFeatureError("invalid", "Write a message first.");
  const row = getSessionRow(params.id);
  if (!row) throw new AiFeatureError("not_found", "Session not found.");

  if (user.role === "teacher") {
    sendTeacherMessage(params.id, user, content);
    return { session: getSessionView(params.id) };
  }
  if (row.student_id !== user.id) throw new AiFeatureError("forbidden", "This is not your session.");
  const turn = await handleStudentTurn(params.id, content);
  return { turn, session: getSessionView(params.id) };
});
