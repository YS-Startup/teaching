import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftConferencePoints } from "@/lib/services/ai";

/** Draft talking points for a meeting with one student's family. Nothing is saved or sent. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params, body }) => {
  const studentId = text(body.studentId, 60);
  if (!studentId) throw new AiFeatureError("invalid", "Choose a student.");
  return draftConferencePoints(user, text(params.id, 60), studentId);
});
