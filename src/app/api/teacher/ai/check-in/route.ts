import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { draftCheckInMessage } from "@/lib/services/ai";
import { handleError } from "@/lib/api";

/** Draft a short message to a family about one student. The teacher reads it before sending. */
export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ studentId?: unknown; recipientId?: unknown }>(request);
  if (typeof body.studentId !== "string" || typeof body.recipientId !== "string") {
    return jsonError("invalid", "Choose a family to write to.", 400);
  }
  try {
    return json(await draftCheckInMessage(auth.user, body.studentId, body.recipientId));
  } catch (error) {
    return handleError(error);
  }
}
