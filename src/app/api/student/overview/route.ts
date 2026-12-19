import { json, requireUser } from "@/lib/auth/user";
import { getStudentOverview } from "@/lib/services/student";
import { handleError } from "@/lib/api";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["student"]);
  if (!auth.ok) return auth.response;
  try {
    return json(getStudentOverview(auth.user));
  } catch (error) {
    return handleError(error);
  }
}
