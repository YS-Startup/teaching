import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai/core";
import { draftEssayFeedback } from "@/lib/services/ai/tools/chinese";

/** Draft comments on one student's essay. No score is given; nothing is saved or released. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const essay = text(body.text, 6000);
  if (!classId || !essay) throw new AiFeatureError("invalid", "请选择班级并粘贴学生的作文。");
  return draftEssayFeedback(user, { classId, text: essay, notes: text(body.notes, 1000) });
});
