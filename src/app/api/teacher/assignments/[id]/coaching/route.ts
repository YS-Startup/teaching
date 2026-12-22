import { aiRoute } from "@/lib/ai-route";
import { AiFeatureError, setStarterLevel } from "@/lib/services/ai";

/** Open or close coaching on an assignment, and set how far it may go: 0 off, 1 a guiding question, 2 a question and its hint. */
export const PATCH = aiRoute<{ id: string }>(
  ["teacher"],
  async ({ user, params, body }) => {
    if (typeof body.level !== "number") throw new AiFeatureError("invalid", "Choose a coaching level.");
    return setStarterLevel(user, params.id, body.level);
  },
  "PATCH",
);
