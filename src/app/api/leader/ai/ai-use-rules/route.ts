import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftAiUseRules } from "@/lib/services/ai";

/** Draft the school rule on the use of generative AI. Nothing is saved or published. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftAiUseRules(user, { statement: text(body.statement, 1000), notes: text(body.notes, 1000) }),
);
