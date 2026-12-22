import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, checkHomeworkQuality } from "@/lib/services/ai";

/** Check a draft assignment for repetition, time, wording, answer leaks, difficulty and values. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const assignmentId = text(body.assignmentId, 60);
  if (!assignmentId) throw new AiFeatureError("invalid", "请选择一份作业。");
  return checkHomeworkQuality(user, { assignmentId, notes: text(body.notes, 1000) });
});
