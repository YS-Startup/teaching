import { json, requireUser } from "@/lib/auth/user";
import { listAlerts } from "@/lib/services/leader";
import { handleError } from "@/lib/api";
import type { AlertStatus } from "@/lib/types";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const status = new URL(request.url).searchParams.get("status");
  const valid = status === "open" || status === "acknowledged" || status === "resolved";
  try {
    return json({ alerts: listAlerts(auth.user.schoolId, valid ? (status as AlertStatus) : undefined) });
  } catch (error) {
    return handleError(error);
  }
}
