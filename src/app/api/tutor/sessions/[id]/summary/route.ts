import { json, requireUser } from "@/lib/auth/user";
import { summarizeSession } from "@/lib/services/ai";
import { handleError, type RouteContext } from "@/lib/api";

/** A summary of one study-partner session, for the teacher of the class or a leader. */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher", "leader"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    return json(await summarizeSession(auth.user, id));
  } catch (error) {
    return handleError(error);
  }
}
