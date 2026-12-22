import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftWeeklyHomeworkPlan } from "@/lib/services/ai";

/** Draft a week of homework for a topic, inside what the grade may still be given. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写主题。");
  // A number the person typed; anything else is read as no other homework set for the day.
  const raw = typeof body.otherMinutes === "string" ? Number(body.otherMinutes) : body.otherMinutes;
  const otherMinutes = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
  return draftWeeklyHomeworkPlan(user, { classId, topic, otherMinutes, notes: text(body.notes, 1000) });
});
