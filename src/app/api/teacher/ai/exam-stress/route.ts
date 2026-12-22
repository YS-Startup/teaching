import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftExamStress } from "@/lib/services/ai/tools/exam";

/** Draft a session for students before or after an exam. No class, no student; nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (!topic) throw new AiFeatureError("invalid", "请填写主题。");
  return draftExamStress(user, { topic, notes: text(body.notes, 1000) });
});
