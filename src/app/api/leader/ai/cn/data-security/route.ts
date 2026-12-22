import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftDataSecurity } from "@/lib/services/ai";

/** Draft the data security and cross-border transfer scheme. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftDataSecurity(user, { notes: text(body.notes, 1000) }),
);
