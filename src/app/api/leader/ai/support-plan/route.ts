import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { draftSupportPlanFor } from "@/lib/services/ai";
import { handleError } from "@/lib/api";

/** Draft a support plan from the factors behind a flag. An educator saves it; the draft never does. */
export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ studentId?: unknown }>(request);
  if (typeof body.studentId !== "string") {
    return jsonError("invalid", "Choose a student.", 400);
  }
  try {
    return json(await draftSupportPlanFor(auth.user, body.studentId));
  } catch (error) {
    return handleError(error);
  }
}
