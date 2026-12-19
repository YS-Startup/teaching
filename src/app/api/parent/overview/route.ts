import { json, requireUser } from "@/lib/auth/user";
import { getParentOverview } from "@/lib/services/parent";
import { handleError } from "@/lib/api";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["parent"]);
  if (!auth.ok) return auth.response;
  try {
    return json(getParentOverview(auth.user));
  } catch (error) {
    return handleError(error);
  }
}
