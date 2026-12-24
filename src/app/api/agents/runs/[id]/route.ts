import { handleError } from "@/lib/api";
import { json, requireUser } from "@/lib/auth/user";
import { discardRun, getRun } from "@/lib/services/ai/agents";

/** One run of the signed-in person, with its steps and what it proposed. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  const auth = requireUser(request, ["teacher", "parent", "leader"]);
  if (!auth.ok) return auth.response;
  try {
    const { id } = await context.params;
    return json({ run: getRun(auth.user, id) });
  } catch (error) {
    return handleError(error);
  }
}

/** Discard a run with everything it holds. */
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  const auth = requireUser(request, ["teacher", "parent", "leader"]);
  if (!auth.ok) return auth.response;
  try {
    const { id } = await context.params;
    discardRun(auth.user, id);
    return json({ discarded: true });
  } catch (error) {
    return handleError(error);
  }
}
