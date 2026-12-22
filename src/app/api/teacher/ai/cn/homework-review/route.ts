import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftHomeworkReview } from "@/lib/services/ai";

/** Draft what to say in class about one assignment, from what the class did. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const assignmentId = text(body.assignmentId, 60);
  if (!assignmentId) throw new AiFeatureError("invalid", "请选择一份作业。");
  return draftHomeworkReview(user, { assignmentId, notes: text(body.notes, 1000) });
});
