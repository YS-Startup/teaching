import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { summariseAiUse } from "@/lib/services/ai";

/** Summarise a class's AI-use statements on one assignment. No student is named; nothing is saved. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params }) =>
  summariseAiUse(user, text(params.id, 60)),
);
