import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, translateFormForParent } from "@/lib/services/ai";

/** A form's title, description and field labels in the family's language. Nothing is stored. */
export const POST = aiRoute<{ id: string }>(["parent"], async ({ user, body, params }) => {
  const studentId = text(body.studentId, 60);
  if (!studentId) throw new AiFeatureError("invalid", "Choose the child the form is for.");
  return translateFormForParent(user, params.id, studentId);
});
