import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftInterventionReview } from "@/lib/services/ai";

/** Draft a review of a support plan. The plan is never changed and no decision is recorded. */
export const POST = aiRoute(["leader"], async ({ user, body }) => {
  const studentId = text(body.studentId, 60);
  if (!studentId) throw new AiFeatureError("invalid", "Choose a student.");
  return draftInterventionReview(user, { studentId });
});
