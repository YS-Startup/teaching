import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftParentMeeting } from "@/lib/services/ai/tools/home-school";

/** Draft a parent-meeting plan. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (!topic) throw new AiFeatureError("invalid", "请填写家长会的主题。");
  return draftParentMeeting(user, { topic, notes: text(body.notes, 2000) });
});
