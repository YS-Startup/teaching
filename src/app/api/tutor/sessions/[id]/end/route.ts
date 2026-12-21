import { json, requireUser } from "@/lib/auth/user";
import { endSessionWithRecap } from "@/lib/services/ai";
import { handleError, type RouteContext } from "@/lib/api";

/** End a session. The student gets a short recap of what they did. */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["student", "teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    return json({ session: await endSessionWithRecap(auth.user, id) });
  } catch (error) {
    return handleError(error);
  }
}
