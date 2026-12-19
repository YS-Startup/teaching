import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { extendSession } from "@/lib/services/tutor";
import { handleError, text, type RouteContext } from "@/lib/api";

/** A teacher adds time to a session near its limit. A reason is required and recorded. */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<{ minutes?: unknown; reason?: unknown }>(request);
  if (typeof body.minutes !== "number") {
    return jsonError("invalid", "Enter the number of minutes to add.", 400);
  }
  try {
    return json({ session: extendSession(auth.user, id, body.minutes, text(body.reason, 300)) });
  } catch (error) {
    return handleError(error);
  }
}
