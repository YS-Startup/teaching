import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai/core";
import { draftWordsReview } from "@/lib/services/ai/tools/chinese";

/** Draft a review of characters, words and sentences for a focus, a lesson or a unit. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写复习重点或课文名称。");
  return draftWordsReview(user, { classId, topic, notes: text(body.notes, 1000) });
});
