import { json, requireUser } from "@/lib/auth/user";
import { getSessionView, requestHelp } from "@/lib/services/tutor";
import { handleError, type RouteContext } from "@/lib/api";

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["student"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    const message = requestHelp(id, auth.user);
    return json({ message, session: getSessionView(id) });
  } catch (error) {
    return handleError(error);
  }
}
