import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftFamilyEduAdvice } from "@/lib/services/ai/tools/home-school";

/** Draft family-education advice for one student of the teacher's own class. Nothing is saved or sent. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const studentId = text(body.studentId, 60);
  if (!classId || !studentId) throw new AiFeatureError("invalid", "请选择班级和学生。");
  return draftFamilyEduAdvice(user, { classId, studentId, notes: text(body.notes, 1000) });
});
