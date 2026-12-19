import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { submitAssignment } from "@/lib/services/student";
import { handleError, type RouteContext } from "@/lib/api";

export async function POST(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const auth = requireUser(request, ["student"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<{ answers?: unknown }>(request);
  if (typeof body.answers !== "object" || body.answers === null || Array.isArray(body.answers)) {
    return jsonError("invalid", "Answers are required.", 400);
  }
  try {
    const result = submitAssignment(auth.user, id, body.answers as Record<string, string>);
    return json(result);
  } catch (error) {
    return handleError(error);
  }
}
