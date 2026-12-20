import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { getFormForStaff, setFormStatus } from "@/lib/services/forms";
import { handleError, type RouteContext } from "@/lib/api";

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    const form = getFormForStaff(auth.user, id);
    // A form another teacher created is reported as missing, not as forbidden.
    if (!form) return jsonError("not_found", "Form not found.", 404);
    return json(form);
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<Record<string, unknown>>(request);
  if (body.status === undefined || body.status === null || typeof body.status !== "string") {
    return jsonError("invalid", "Send the status the form should have.", 400);
  }
  try {
    return json(setFormStatus(auth.user, id, body.status));
  } catch (error) {
    return handleError(error);
  }
}
