import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai/core";
import { draftEssayPrompt } from "@/lib/services/ai/tools/chinese";

/** Draft a writing prompt for a theme or a unit. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写写作主题。");
  return draftEssayPrompt(user, { classId, topic, notes: text(body.notes, 1000) });
});
