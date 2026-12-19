import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { saveIntervention, setInterventionStatus } from "@/lib/services/leader";
import { handleError, text } from "@/lib/api";

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{
    studentId?: unknown;
    tier?: unknown;
    goal?: unknown;
    strategy?: unknown;
  }>(request);
  if (typeof body.studentId !== "string" || typeof body.tier !== "number") {
    return jsonError("invalid", "Choose a student and a tier.", 400);
  }
  try {
    const result = saveIntervention(auth.user, {
      studentId: body.studentId,
      tier: body.tier,
      goal: text(body.goal, 300),
      strategy: text(body.strategy, 500),
    });
    return json(result, result.updated ? 200 : 201);
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{ id?: unknown; status?: unknown }>(request);
  if (
    typeof body.id !== "string" ||
    (body.status !== "active" && body.status !== "monitoring" && body.status !== "closed")
  ) {
    return jsonError("invalid", "Choose a plan and a status.", 400);
  }
  try {
    setInterventionStatus(auth.user, body.id, body.status);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
