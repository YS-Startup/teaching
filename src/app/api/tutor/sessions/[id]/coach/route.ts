import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError, coachInSession, isSessionCoachMode } from "@/lib/services/ai";

/**
 * A coaching turn in a study session: explain your thinking, say it another
 * way, word help, or one of the six subject turns. It goes through the study
 * partner's own pipeline.
 */
export const POST = aiRoute<{ id: string }>(["student"], async ({ user, params, body }) => {
  const mode = body.mode;
  if (!isSessionCoachMode(mode)) {
    throw new AiFeatureError("invalid", "Choose what to ask the study partner.");
  }
  return { session: await coachInSession(user, params.id, mode, text(body.text, 1000)) };
});
