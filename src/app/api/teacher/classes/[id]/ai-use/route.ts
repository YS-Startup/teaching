import { aiRoute } from "@/lib/ai-route";
import { describeClassAiUse } from "@/lib/services/ai";

/** Describe how a class used the study partner in the last 30 days. Nothing is saved. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params }) =>
  describeClassAiUse(user, params.id),
);
