import { json, requireUser } from "@/lib/auth/user";
import { sendFormReminders } from "@/lib/services/forms";
import { handleError, type RouteContext } from "@/lib/api";

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    return json(sendFormReminders(auth.user, id));
  } catch (error) {
    return handleError(error);
  }
}
