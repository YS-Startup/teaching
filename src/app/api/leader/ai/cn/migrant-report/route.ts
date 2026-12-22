import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftMigrantReport } from "@/lib/services/ai/cn/region";

/** Draft the report on migrant children and children left behind. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) => draftMigrantReport(user, { notes: text(body.notes, 1000) }));
