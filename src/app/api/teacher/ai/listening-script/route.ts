import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftListeningScript } from "@/lib/services/ai/tools/english";

/** Draft a listening script, its questions and the recording notes for a topic. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写主题。");
  return draftListeningScript(user, { classId, topic, notes: text(body.notes, 1000) });
});
