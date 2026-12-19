import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { reportAbsence } from "@/lib/services/parent";
import { handleError, text } from "@/lib/api";

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["parent"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ studentId?: unknown; date?: unknown; reason?: unknown }>(request);
  if (typeof body.studentId !== "string" || typeof body.date !== "string") {
    return jsonError("invalid", "Choose a child and a date.", 400);
  }
  try {
    return json(reportAbsence(auth.user, body.studentId, body.date, text(body.reason, 500)), 201);
  } catch (error) {
    return handleError(error);
  }
}
