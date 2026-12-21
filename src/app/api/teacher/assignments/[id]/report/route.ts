import { json, requireUser } from "@/lib/auth/user";
import { reportOnAssignment } from "@/lib/services/ai";
import { handleError, type RouteContext } from "@/lib/api";

/** What one assignment shows about a class. A draft for the teacher; nothing is published. */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    return json(await reportOnAssignment(auth.user, id));
  } catch (error) {
    return handleError(error);
  }
}
