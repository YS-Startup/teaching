import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftCollectivePrep } from "@/lib/services/ai/tools/research";

/** Draft the minutes of a collective preparation meeting from the record of the discussion. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的主题。");
  return draftCollectivePrep(user, { topic, notes: text(body.notes, 2000) });
});
