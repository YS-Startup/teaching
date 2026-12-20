import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { submitFormResponse } from "@/lib/services/forms";
import { handleError, type RouteContext } from "@/lib/api";

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["parent"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<Record<string, unknown>>(request);
  if (typeof body.studentId !== "string" || !body.studentId) {
    return jsonError("invalid", "Say which child the form is for.", 400);
  }
  try {
    const result = submitFormResponse(
      auth.user,
      id,
      body.studentId,
      body.answers,
      typeof body.signedName === "string" ? body.signedName : "",
      body.attested,
    );
    return json(result, 201);
  } catch (error) {
    return handleError(error);
  }
}
