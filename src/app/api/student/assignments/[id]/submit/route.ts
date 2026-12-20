import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { submitAssignment } from "@/lib/services/student";
import { handleError, type RouteContext } from "@/lib/api";
import { AI_USE_NOTE_MAX } from "@/lib/types";

export async function POST(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const auth = requireUser(request, ["student"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<{ answers?: unknown; aiUseNote?: unknown }>(request);
  if (typeof body.answers !== "object" || body.answers === null || Array.isArray(body.answers)) {
    return jsonError("invalid", "Answers are required.", 400);
  }

  // The AI-use statement is optional. It must be text, and at most 500 characters once trimmed.
  let aiUseNote: string | undefined;
  if (body.aiUseNote !== undefined && body.aiUseNote !== null) {
    if (typeof body.aiUseNote !== "string") {
      return jsonError("invalid", "The AI-use statement must be text.", 400);
    }
    aiUseNote = body.aiUseNote.trim();
    // Count code points, not UTF-16 code units, so an emoji or other astral character counts as one.
    if ([...aiUseNote].length > AI_USE_NOTE_MAX) {
      return jsonError(
        "invalid",
        `The AI-use statement must be ${AI_USE_NOTE_MAX} characters or fewer.`,
        400,
      );
    }
  }

  try {
    const result = submitAssignment(auth.user, id, body.answers as Record<string, string>, aiUseNote);
    return json(result);
  } catch (error) {
    return handleError(error);
  }
}
