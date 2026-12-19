import { json, requireUser } from "@/lib/auth/user";
import { getEarlyWarning } from "@/lib/services/leader";
import { handleError } from "@/lib/api";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  try {
    return json({ students: getEarlyWarning(auth.user.schoolId) });
  } catch (error) {
    return handleError(error);
  }
}
