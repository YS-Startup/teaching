import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftMobileStudentsReport } from "@/lib/services/ai/tools/region";

/** Draft the report on migrant children and children left behind. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) => draftMobileStudentsReport(user, { notes: text(body.notes, 1000) }));
