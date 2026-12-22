import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftDiscussionQuestions } from "@/lib/services/ai";

/** Draft discussion questions for a class. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "Choose a class and write a topic.");
  return draftDiscussionQuestions(user, { classId, topic, notes: text(body.notes, 1000) });
});
