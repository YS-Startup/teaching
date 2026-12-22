import { aiRoute } from "@/lib/ai-route";
import { explainTermProgress } from "@/lib/services/ai";

/** The term so far in plain language, for the child's parent or guardian. Nothing is saved. */
export const POST = aiRoute<{ id: string }>(["parent"], async ({ user, params }) =>
  explainTermProgress(user, params.id),
);
