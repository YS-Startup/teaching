import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftSpaceInstructions } from "@/lib/services/ai";

/** Draft the coaching instructions of a space the teacher is setting up. Nothing is saved. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const topic = text(body.topic, 200);
  if (!classId || !topic) throw new AiFeatureError("invalid", "Choose a class and write a topic.");
  return draftSpaceInstructions(user, {
    classId,
    title: text(body.title, 120),
    topic,
    guardrails: body.guardrails,
    instructions: text(body.instructions, 1000),
  });
});
