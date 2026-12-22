import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftAestheticActivity } from "@/lib/services/ai/tools/homeroom";

/** Draft an activity in aesthetic education for one of the teacher's classes. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId) throw new AiFeatureError("invalid", "请选择班级。");
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的主题。");
  return draftAestheticActivity(user, { classId, topic, notes: text(body.notes, 1000) });
});
