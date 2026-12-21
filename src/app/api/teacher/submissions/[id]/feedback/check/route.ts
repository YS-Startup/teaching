import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { checkFeedbackDraft } from "@/lib/services/ai";
import { handleError, text, type RouteContext } from "@/lib/api";

/** Check the wording of feedback before it is released. Advisory: the teacher decides. */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<{ feedback?: unknown }>(request);
  const feedback = text(body.feedback, 2000);
  if (!feedback) return jsonError("invalid", "Write the feedback first.", 400);
  try {
    return json(await checkFeedbackDraft(auth.user, id, feedback));
  } catch (error) {
    return handleError(error);
  }
}
