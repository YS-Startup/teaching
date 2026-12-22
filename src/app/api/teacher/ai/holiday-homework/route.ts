import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftHolidayHomework } from "@/lib/services/ai";

/** Draft practice tasks for a holiday or a theme. Nothing is saved or sent home. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写假期或主题。");
  return draftHolidayHomework(user, { classId, topic, notes: text(body.notes, 1000) });
});
