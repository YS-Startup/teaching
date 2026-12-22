import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftHomeworkTiered } from "@/lib/services/ai";

/** Draft basic, intermediate and optional tasks for a topic. Nothing is saved or assigned. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写主题。");
  return draftHomeworkTiered(user, { classId, topic, notes: text(body.notes, 1000) });
});
