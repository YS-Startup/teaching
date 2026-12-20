import { json, jsonError, requireUser } from "@/lib/auth/user";
import { getFormForParent } from "@/lib/services/forms";
import { handleError, type RouteContext } from "@/lib/api";

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["parent"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const studentId = new URL(request.url).searchParams.get("studentId") ?? "";
  if (!studentId) return jsonError("invalid", "Say which child the form is for.", 400);
  try {
    const form = getFormForParent(auth.user, id, studentId);
    // Another family's child, or a form this family is not addressed, is missing.
    if (!form) return jsonError("not_found", "Form not found.", 404);
    return json(form);
  } catch (error) {
    return handleError(error);
  }
}
