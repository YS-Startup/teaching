import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftMinorAudit } from "@/lib/services/ai";

/** Draft the audit of the requirements for protecting minors. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftMinorAudit(user, { notes: text(body.notes, 1000) }),
);
