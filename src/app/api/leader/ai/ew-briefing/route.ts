import { aiRoute } from "@/lib/ai-route";
import { draftEwBriefing } from "@/lib/services/ai";

/** Draft the weekly early-warning briefing from counts. Nothing is saved or sent. */
export const POST = aiRoute(["leader"], async ({ user }) => draftEwBriefing(user));
