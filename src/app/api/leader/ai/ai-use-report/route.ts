import { aiRoute } from "@/lib/ai-route";
import { draftAiUseReport } from "@/lib/services/ai";

/** Draft the one-page AI use report for the board. Nothing is published. */
export const POST = aiRoute(["leader"], async ({ user }) => draftAiUseReport(user));
