import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftTitleStatement } from "@/lib/services/ai/tools/research";

/** Draft a title or post statement from the teacher's own facts. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的申报职称、岗位或学科。");
  return draftTitleStatement(user, { topic, notes: text(body.notes, 2000) });
});
