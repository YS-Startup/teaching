import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftPrivacyImpactAssessment } from "@/lib/services/ai";

/** Draft the personal information protection impact assessment. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) => draftPrivacyImpactAssessment(user, { notes: text(body.notes, 1000) }));
