import { aiRoute } from "@/lib/ai-route";
import { advanceRun } from "@/lib/services/ai/agents";

/** Take the run's next step: one tool, one correction, or the finish. */
export const POST = aiRoute<{ id: string }>(["teacher", "parent", "leader"], async ({ user, params }) => {
  const run = await advanceRun(user, params.id);
  return { run };
});
