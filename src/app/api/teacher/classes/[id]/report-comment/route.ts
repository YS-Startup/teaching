import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftReportComment } from "@/lib/services/ai";

/** Draft one paragraph on a student's term. Nothing is saved or sent: the teacher decides the words. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params, body }) => {
  const studentId = text(body.studentId, 60);
  if (!studentId) throw new AiFeatureError("invalid", "Choose a student.");
  return draftReportComment(user, text(params.id, 60), studentId);
});
