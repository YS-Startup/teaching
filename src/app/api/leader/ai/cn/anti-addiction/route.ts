import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftAntiAddiction } from "@/lib/services/ai";

/** Draft the anti-addiction and youth-mode scheme. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftAntiAddiction(user, { notes: text(body.notes, 1000) }),
);
