import { json, requireUser } from "@/lib/auth/user";
import { listMonitor } from "@/lib/services/tutor";
import { handleError } from "@/lib/api";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher"]);
  if (!auth.ok) return auth.response;
  try {
    return json({ sessions: listMonitor(auth.user.id) });
  } catch (error) {
    return handleError(error);
  }
}
