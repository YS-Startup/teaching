import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftEthicsPrompt } from "@/lib/services/ai/tools/research";

/** Draft the professional-ethics self-check from what the teacher says they do. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的岗位或时段。");
  return draftEthicsPrompt(user, { topic, notes: text(body.notes, 2000) });
});
