import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, checkReadability } from "@/lib/services/ai";

/** Explain the reading difficulty of a pasted text for a class. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const passage = text(body.text, 6000);
  if (!classId || !passage) throw new AiFeatureError("invalid", "Choose a class and paste a text.");
  return checkReadability(user, { classId, text: passage });
});
