import { aiRoute } from "@/lib/ai-route";
import { endSessionWithRecap } from "@/lib/services/ai";

/**
 * End a session. The student gets a short recap of what they did, and may write one sentence about
 * what they learned first. A reflection is a coaching turn, so this counts against the person's
 * limit like any other AI request.
 */
export const POST = aiRoute<{ id: string }>(["student", "teacher"], async ({ user, params, body }) => {
  const reflection = typeof body.reflection === "string" ? body.reflection.slice(0, 1000) : "";
  return { session: await endSessionWithRecap(user, params.id, reflection) };
});
