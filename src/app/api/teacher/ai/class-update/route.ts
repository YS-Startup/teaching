import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftClassUpdate } from "@/lib/services/ai";

/** Draft a class update for families in the school's three languages. Nothing is sent. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  if (!classId) throw new AiFeatureError("invalid", "Choose a class.");
  return draftClassUpdate(user, { classId, notes: text(body.notes, 500) });
});
