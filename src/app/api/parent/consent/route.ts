import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { setConsent } from "@/lib/services/parent";
import { handleError } from "@/lib/api";

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["parent"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ studentId?: unknown; granted?: unknown }>(request);
  if (typeof body.studentId !== "string" || typeof body.granted !== "boolean") {
    return jsonError("invalid", "Choose a child and a decision.", 400);
  }
  try {
    return json(setConsent(auth.user, body.studentId, body.granted));
  } catch (error) {
    return handleError(error);
  }
}
