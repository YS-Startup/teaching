import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AUDIT_FEATURES } from "@/lib/ai/directory";
import { logAiAction } from "@/lib/services/audit";
import { AiFeatureError } from "@/lib/services/ai";

/**
 * Record whether an AI draft was useful. The rating is an audit row: it
 * creates no fact about a student and changes nothing about the draft.
 */
export const POST = aiRoute(["student", "teacher", "parent", "leader"], async ({ user, body }) => {
  const feature = text(body.feature, 60);
  const rating = body.rating === "helpful" || body.rating === "not_helpful" ? body.rating : null;
  if (!feature || !rating) throw new AiFeatureError("invalid", "Choose a rating.");
  if (!AUDIT_FEATURES.includes(feature)) throw new AiFeatureError("invalid", "Unknown feature.");
  logAiAction({
    schoolId: user.schoolId,
    actorId: user.id,
    actorRole: user.role,
    feature: "draft_rating",
    provider: "none",
    status: rating,
    summary: feature,
  });
  return { recorded: true };
});
