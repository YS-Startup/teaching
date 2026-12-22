import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, stuckStarter } from "@/lib/services/ai";

/**
 * A guiding question on one question of an assignment the teacher has opened
 * to coaching. What the student typed is not stored.
 */
export const POST = aiRoute<{ id: string }>(["student"], async ({ user, params, body }) => {
  const questionId = text(body.questionId, 60);
  if (!questionId) throw new AiFeatureError("invalid", "Choose a question.");
  return stuckStarter(user, params.id, questionId, text(body.text, 1000));
});
