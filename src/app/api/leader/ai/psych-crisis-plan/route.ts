import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftPsychCrisisPlan } from "@/lib/services/ai/tools/wellbeing";

/** Draft the school's psychological crisis plan. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) => draftPsychCrisisPlan(user, { notes: text(body.notes, 1000) }));
