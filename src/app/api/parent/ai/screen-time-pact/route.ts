import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftScreenTimePact } from "@/lib/services/ai";

/** Draft a family agreement on screens for a parent's own child. Nothing is saved. */
export const POST = aiRoute(["parent"], async ({ user, body }) => {
  const studentId = text(body.studentId, 60);
  if (!studentId) throw new AiFeatureError("invalid", "请选择孩子。");
  return draftScreenTimePact(user, { studentId, notes: text(body.notes, 1000) });
});
