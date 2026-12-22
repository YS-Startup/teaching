import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftExamBlueprint } from "@/lib/services/ai/tools/exam";

/** Draft the two-way specification table of an exam. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写考试范围。");
  return draftExamBlueprint(user, { classId, topic, notes: text(body.notes, 1000) });
});
