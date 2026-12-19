import { json, readJson, requireUser } from "@/lib/auth/user";
import { getSchool, updatePolicy } from "@/lib/services/school";
import { listAuditLog } from "@/lib/services/leader";
import { logAiAction } from "@/lib/services/audit";
import { handleError } from "@/lib/api";
import type { SchoolPolicy } from "@/lib/types";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const params = new URL(request.url).searchParams;
  try {
    return json({
      policy: getSchool(auth.user.schoolId).policy,
      audit: listAuditLog(auth.user.schoolId, {
        feature: params.get("feature") ?? undefined,
        status: params.get("status") ?? undefined,
        limit: Number(params.get("limit") ?? 100),
      }),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<Partial<SchoolPolicy>>(request);
  try {
    const policy = updatePolicy(auth.user.schoolId, body);
    logAiAction({
      schoolId: auth.user.schoolId,
      actorId: auth.user.id,
      actorRole: auth.user.role,
      feature: "policy",
      provider: "none",
      status: "policy_updated",
      summary: Object.keys(body).join(","),
    });
    return json({ policy });
  } catch (error) {
    return handleError(error);
  }
}
