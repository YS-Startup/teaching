import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, estimateHomeworkTime } from "@/lib/services/ai";

/** Estimate how long an assignment takes and whether it fits the homework limit. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const assignmentId = text(body.assignmentId, 60);
  if (!assignmentId) throw new AiFeatureError("invalid", "请选择一份作业。");
  return estimateHomeworkTime(user, { assignmentId, notes: text(body.notes, 1000) });
});
