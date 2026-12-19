import { json, requireUser } from "@/lib/auth/user";
import { listStudentAssignments } from "@/lib/services/student";
import { handleError } from "@/lib/api";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["student"]);
  if (!auth.ok) return auth.response;
  try {
    return json({ assignments: listStudentAssignments(auth.user.id) });
  } catch (error) {
    return handleError(error);
  }
}
