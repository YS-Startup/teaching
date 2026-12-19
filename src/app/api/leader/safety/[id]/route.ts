import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { updateAlert } from "@/lib/services/leader";
import { handleError, text, type RouteContext } from "@/lib/api";

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<{ action?: unknown; notes?: unknown }>(request);
  if (body.action !== "acknowledge" && body.action !== "resolve") {
    return jsonError("invalid", "Action must be acknowledge or resolve.", 400);
  }
  try {
    return json({ alert: updateAlert(auth.user, id, body.action, text(body.notes, 500)) });
  } catch (error) {
    return handleError(error);
  }
}
