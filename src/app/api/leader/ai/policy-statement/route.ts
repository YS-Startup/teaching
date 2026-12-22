import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftPolicyStatement } from "@/lib/services/ai";

/**
 * Draft the approved-use statement in plain language. The statement in the
 * form is used when it is sent; otherwise the saved one is. Nothing is saved.
 */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftPolicyStatement(user, { statement: text(body.statement, 2000) }),
);
