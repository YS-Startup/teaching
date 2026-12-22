import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftParentTalk } from "@/lib/services/ai/tools/home-school";

/** Draft what to say in a conversation with a parent. Nothing is saved or sent. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (!topic) throw new AiFeatureError("invalid", "请填写这次沟通的目的。");
  return draftParentTalk(user, { topic, notes: text(body.notes, 2000) });
});
