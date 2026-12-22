import { aiRoute } from "@/lib/ai-route";
import { AiFeatureError, summarizeFormResponses } from "@/lib/services/ai";

/** Group the written answers of a form into themes. Nothing is saved. */
export const POST = aiRoute<{ id: string }>(["teacher", "leader"], async ({ user, params }) => {
  if (!params.id) throw new AiFeatureError("invalid", "Choose a form.");
  return summarizeFormResponses(user, params.id);
});
