import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftZzpjComment } from "@/lib/services/ai/cn/exam";

/** Draft the comprehensive quality comment on one student. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const studentId = text(body.studentId, 60);
  if (!classId || !studentId) throw new AiFeatureError("invalid", "请选择班级和学生。");
  return draftZzpjComment(user, { classId, studentId, notes: text(body.notes, 1000) });
});
