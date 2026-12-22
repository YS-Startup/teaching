import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftKeyPoints } from "@/lib/services/ai";

/** Draft the key points, the difficulties and the errors to expect. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写主题。");
  return draftKeyPoints(user, { classId, topic, notes: text(body.notes, 1000) });
});
