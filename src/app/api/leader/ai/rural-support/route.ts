import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftRuralSupport } from "@/lib/services/ai/tools/region";

/** Draft the measures for supporting rural schools. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) => draftRuralSupport(user, { notes: text(body.notes, 1000) }));
