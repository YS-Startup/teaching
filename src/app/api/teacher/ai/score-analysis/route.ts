import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftScoreAnalysis } from "@/lib/services/ai/tools/exam";

/** Draft the analysis of a class's marks on one piece of work. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const assignmentId = text(body.assignmentId, 60);
  if (!assignmentId) throw new AiFeatureError("invalid", "请选择一份作业。");
  return draftScoreAnalysis(user, { assignmentId, notes: text(body.notes, 1000) });
});
