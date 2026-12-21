import { json, requireUser } from "@/lib/auth/user";
import { translateMessage } from "@/lib/services/ai";
import { handleError, type RouteContext } from "@/lib/api";

/** Translate a message into the reader's own language. The original is kept. */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher", "parent", "leader"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    return json(await translateMessage(auth.user, id));
  } catch (error) {
    return handleError(error);
  }
}
