import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftTeacherAiLiteracy } from "@/lib/services/ai/tools/research";

/** Draft the AI literacy self-assessment from how the teacher uses digital and AI tools now. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的任教学科或工作场景。");
  return draftTeacherAiLiteracy(user, { topic, notes: text(body.notes, 2000) });
});
