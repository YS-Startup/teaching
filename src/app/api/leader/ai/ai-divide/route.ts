import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftAiDivide } from "@/lib/services/ai/tools/region";

/** Assess who the school's own tools reach, from the platform's own counts. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) => draftAiDivide(user, { notes: text(body.notes, 1000) }));
