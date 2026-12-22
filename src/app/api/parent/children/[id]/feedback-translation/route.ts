import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, translateFeedback } from "@/lib/services/ai";

/** Translate the approved feedback on one piece of a child's work. Nothing is stored. */
export const POST = aiRoute<{ id: string }>(["parent"], async ({ user, body, params }) => {
  const assignmentId = text(body.assignmentId, 60);
  if (!assignmentId) throw new AiFeatureError("invalid", "Choose the work to translate.");
  return translateFeedback(user, params.id, assignmentId);
});
