import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftPlainInstructions } from "@/lib/services/ai";

/** Rewrite an assignment's instructions as steps. A draft for the teacher; nothing is saved. */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params }) =>
  draftPlainInstructions(user, text(params.id, 60)),
);
