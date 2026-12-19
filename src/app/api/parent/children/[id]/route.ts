import { json, jsonError, requireUser } from "@/lib/auth/user";
import { getChildDetail } from "@/lib/services/parent";
import { handleError, type RouteContext } from "@/lib/api";

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["parent"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    const child = getChildDetail(auth.user.id, id);
    // A child who is not linked to this parent is reported as not found.
    if (!child) return jsonError("not_found", "Child not found.", 404);
    return json(child);
  } catch (error) {
    return handleError(error);
  }
}
