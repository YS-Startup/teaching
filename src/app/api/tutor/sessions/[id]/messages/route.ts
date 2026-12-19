import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { handleStudentTurn } from "@/lib/ai/tutor";
import { getSessionRow, getSessionView, sendTeacherMessage } from "@/lib/services/tutor";
import { handleError, text, type RouteContext } from "@/lib/api";

/**
 * Send a message into a session.
 * - A student message runs the full tutor pipeline and returns the reply.
 * - A teacher message is stored for the student to read.
 */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["student", "teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<{ content?: unknown }>(request);
  const content = text(body.content, 2000);
  if (!content) return jsonError("invalid", "Write a message first.", 400);

  try {
    const row = getSessionRow(id);
    if (!row) return jsonError("not_found", "Session not found.", 404);

    if (auth.user.role === "teacher") {
      sendTeacherMessage(id, auth.user, content);
      return json({ session: getSessionView(id) });
    }
    if (row.student_id !== auth.user.id) {
      return jsonError("forbidden", "This is not your session.", 403);
    }
    const turn = await handleStudentTurn(id, content);
    return json({ turn, session: getSessionView(id) });
  } catch (error) {
    return handleError(error);
  }
}
