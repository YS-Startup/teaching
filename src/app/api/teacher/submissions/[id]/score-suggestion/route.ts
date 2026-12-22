import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, suggestShortAnswerScore } from "@/lib/services/ai";

/** Suggest a score for one short answer. The suggestion is never saved: the teacher decides. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params, body }) => {
  const questionId = text(body.questionId, 60);
  if (!questionId) throw new AiFeatureError("invalid", "Choose a question.");
  return suggestShortAnswerScore(user, text(params.id, 60), questionId);
});
