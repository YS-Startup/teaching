import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { startSession } from "@/lib/services/tutor";
import { handleError } from "@/lib/api";

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["student"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ spaceId?: unknown }>(request);
  if (typeof body.spaceId !== "string" || !body.spaceId) {
    return jsonError("invalid", "Choose a space.", 400);
  }
  try {
    return json(startSession(auth.user, body.spaceId), 201);
  } catch (error) {
    return handleError(error);
  }
}
