import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftReteachPractice } from "@/lib/services/ai";

/** Draft a practice set from an assignment's gaps. A draft for the teacher; nothing is saved. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params }) =>
  draftReteachPractice(user, text(params.id, 60)),
);
