import { json, requireUser } from "@/lib/auth/user";
import { endSession, getSessionView } from "@/lib/services/tutor";
import { handleError, type RouteContext } from "@/lib/api";

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["student", "teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    endSession(id, auth.user);
    return json({ session: getSessionView(id) });
  } catch (error) {
    return handleError(error);
  }
}
