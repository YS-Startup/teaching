import { json, jsonError, requireUser } from "@/lib/auth/user";
import { getClassDetail } from "@/lib/services/teacher";
import { handleError, type RouteContext } from "@/lib/api";

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    const detail = getClassDetail(auth.user.id, id);
    if (!detail) return jsonError("not_found", "Class not found.", 404);
    return json(detail);
  } catch (error) {
    return handleError(error);
  }
}
