import { json, requireUser } from "@/lib/auth/user";
import { listSpacesForStudent } from "@/lib/services/tutor";
import { handleError } from "@/lib/api";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["student"]);
  if (!auth.ok) return auth.response;
  try {
    return json({ spaces: listSpacesForStudent(auth.user.id) });
  } catch (error) {
    return handleError(error);
  }
}
