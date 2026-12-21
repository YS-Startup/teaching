import { json, requireUser } from "@/lib/auth/user";
import { summarizeChild } from "@/lib/services/ai";
import { handleError, type RouteContext } from "@/lib/api";

/** A plain-language summary of one child, in the family's language, for their parent or guardian. */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["parent"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    return json(await summarizeChild(auth.user, id));
  } catch (error) {
    return handleError(error);
  }
}
