import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftGroupNotice } from "@/lib/services/ai/tools/home-school";

/** Draft a notice for the class group. Nothing is saved, posted or sent. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (!topic) throw new AiFeatureError("invalid", "请填写要通知的事项。");
  return draftGroupNotice(user, { topic, notes: text(body.notes, 2000) });
});
