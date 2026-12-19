import { json, jsonError, requireUser } from "@/lib/auth/user";
import { markRead } from "@/lib/services/messages";
import { handleError, type RouteContext } from "@/lib/api";

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher", "parent", "leader"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    const changed = markRead(auth.user, id);
    if (!changed) return jsonError("not_found", "Message not found or already read.", 404);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
