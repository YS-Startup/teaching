import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftInquiryLab } from "@/lib/services/ai";

/** Draft an inquiry a class can run, with its safety notes. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写主题。");
  return draftInquiryLab(user, { classId, topic, notes: text(body.notes, 1000) });
});
