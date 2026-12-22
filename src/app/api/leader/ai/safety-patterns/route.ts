import { aiRoute } from "@/lib/ai-route";
import { draftSafetyPatterns } from "@/lib/services/ai";

/** Draft the patterns in 30 days of safety alerts, from counts. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user }) => draftSafetyPatterns(user));
