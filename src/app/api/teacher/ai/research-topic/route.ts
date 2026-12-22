import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftResearchTopic } from "@/lib/services/ai/tools/research";

/** Draft the plan for a small classroom research topic from the background the teacher typed. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的课题名称。");
  return draftResearchTopic(user, { topic, notes: text(body.notes, 2000) });
});
