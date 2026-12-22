import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftFormFromDescription } from "@/lib/services/ai";

/** Draft a form's title, description and fields from a plain description. Nothing is created. */
export const POST = aiRoute(["teacher", "leader"], async ({ user, body }) => {
  const prompt = text(body.prompt, 1000);
  if (prompt.length < 10) {
    throw new AiFeatureError("invalid", "Describe the form in at least 10 characters.");
  }
  return draftFormFromDescription(user, prompt);
});
