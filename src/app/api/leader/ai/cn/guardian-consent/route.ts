import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftGuardianConsent } from "@/lib/services/ai";

/** Draft the consent form for the personal information of students under 14. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftGuardianConsent(user, { notes: text(body.notes, 1000) }),
);
