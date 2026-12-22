import { aiRoute } from "@/lib/ai-route";
import { draftEquityQuestions } from "@/lib/services/ai";

/** Draft the questions a team should ask about differences between groups. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user }) => draftEquityQuestions(user));
