import { json, requireUser } from "@/lib/auth/user";
import { listFormsForParent } from "@/lib/services/forms";
import { handleError } from "@/lib/api";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["parent"]);
  if (!auth.ok) return auth.response;
  try {
    return json({ forms: listFormsForParent(auth.user) });
  } catch (error) {
    return handleError(error);
  }
}
