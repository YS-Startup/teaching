import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftStaffBriefing } from "@/lib/services/ai";

/** Draft a five-minute staff briefing on one topic. Nothing is sent. */
export const POST = aiRoute(["leader"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (!topic) throw new AiFeatureError("invalid", "Choose or write a topic.");
  return draftStaffBriefing(user, { topic });
});
