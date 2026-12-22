import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftParentChildTalk } from "@/lib/services/ai";

/** Draft what to say to a parent's own child about a topic. Nothing is saved. */
export const POST = aiRoute(["parent"], async ({ user, body }) => {
  const studentId = text(body.studentId, 60);
  const topic = text(body.topic, 200);
  if (!studentId || !topic) throw new AiFeatureError("invalid", "请选择孩子并填写要聊的话题。");
  return draftParentChildTalk(user, { studentId, topic, notes: text(body.notes, 1000) });
});
