import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftVariantPractice } from "@/lib/services/ai";

/** Draft three or four variants of one question, each with its answer and steps. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const question = text(body.question, 6000);
  if (!classId || !question) throw new AiFeatureError("invalid", "请选择班级并粘贴题目。");
  return draftVariantPractice(user, { classId, question, notes: text(body.notes, 1000) });
});
