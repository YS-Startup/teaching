import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftGoodNewsMessage } from "@/lib/services/ai";

/** Draft a positive message to a family from facts in the record. Nothing is sent. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const studentId = text(body.studentId, 60);
  const recipientId = text(body.recipientId, 60);
  if (!studentId || !recipientId) throw new AiFeatureError("invalid", "Choose a family to write to.");
  return draftGoodNewsMessage(user, studentId, recipientId);
});
