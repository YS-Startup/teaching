import { json, jsonError, requireUser } from "@/lib/auth/user";
import { canViewSession, getSessionRow, getSessionView } from "@/lib/services/tutor";
import { handleError, type RouteContext } from "@/lib/api";

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["student", "teacher", "leader"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    const row = getSessionRow(id);
    if (!row) return jsonError("not_found", "Session not found.", 404);
    if (!canViewSession(auth.user, row)) {
      return jsonError("forbidden", "You cannot view this session.", 403);
    }
    return json({ session: getSessionView(id) });
  } catch (error) {
    return handleError(error);
  }
}
