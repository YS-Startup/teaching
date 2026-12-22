import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftLessonReflection } from "@/lib/services/ai";

/** Draft a reflection on a lesson from the teacher's notes of what happened. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  const notes = text(body.notes, 1000);
  if (!classId || !topic) throw new AiFeatureError("invalid", "请选择班级并填写课题。");
  // The notes are what the reflection is about: without them there is nothing to reflect on.
  if (!notes) throw new AiFeatureError("invalid", "请填写这节课的实际情况。");
  return draftLessonReflection(user, { classId, topic, notes });
});
