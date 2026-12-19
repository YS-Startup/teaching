import { json, requireUser } from "@/lib/auth/user";
import { getTeacherOverview } from "@/lib/services/teacher";
import { handleError } from "@/lib/api";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  try {
    return json(getTeacherOverview(auth.user));
  } catch (error) {
    return handleError(error);
  }
}
