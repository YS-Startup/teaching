import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftQuizVariant } from "@/lib/services/ai";

/** Draft a second form of a quiz. A draft for the teacher; nothing is saved. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params }) =>
  draftQuizVariant(user, text(params.id, 60)),
);
