import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftCalculationFormat } from "@/lib/services/ai/tools/stem";

/** Draft the standard layout and the checks for one calculation. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const question = text(body.question, 6000);
  if (!classId || !question) throw new AiFeatureError("invalid", "请选择班级并填写题目。");
  return draftCalculationFormat(user, { classId, question, wrongAnswers: text(body.wrongAnswers, 1000), notes: text(body.notes, 1000) });
});
