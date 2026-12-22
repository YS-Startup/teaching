import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, draftToolFamilySummary } from "@/lib/services/ai";

/** Draft the family-facing wording of a tool. Nothing is saved until the leader saves the form. */
export const POST = aiRoute(["leader"], async ({ user, body }) => {
  const name = text(body.name, 120);
  const purpose = text(body.purpose, 500);
  const dataShared = text(body.dataShared, 500);
  if (!name || !purpose) throw new AiFeatureError("invalid", "Write the tool's name and purpose first.");
  return draftToolFamilySummary(user, { name, purpose, dataShared });
});
