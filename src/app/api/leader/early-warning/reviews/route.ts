import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { listReviewsForSchool, recordEarlyWarningReview } from "@/lib/services/governance";
import { handleError } from "@/lib/api";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const limit = Number(new URL(request.url).searchParams.get("limit") ?? 100);
  try {
    return json({ reviews: listReviewsForSchool(auth.user.schoolId, Number.isFinite(limit) ? limit : 100) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<Record<string, unknown>>(request);
  if (
    typeof body.studentId !== "string" ||
    typeof body.decision !== "string" ||
    typeof body.reason !== "string"
  ) {
    return jsonError("invalid", "Choose a student and a decision, and give a reason.", 400);
  }
  try {
    const result = recordEarlyWarningReview(auth.user, {
      studentId: body.studentId,
      decision: body.decision,
      reason: body.reason,
    });
    return json(result, 201);
  } catch (error) {
    return handleError(error);
  }
}
