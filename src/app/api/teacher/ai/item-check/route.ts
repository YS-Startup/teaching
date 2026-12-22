import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, checkQuizItems } from "@/lib/services/ai";

/** Check a draft quiz before it is published. Advisory only; nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  if (!classId) throw new AiFeatureError("invalid", "Choose a class.");
  return checkQuizItems(user, { classId, questions: body.questions, rubric: body.rubric });
});
