import { aiRoute } from "@/lib/ai-route";
import { checkExamMaterial } from "@/lib/services/ai";

/**
 * Check whether a text looks like exam material before it goes into an AI
 * tool. The text is passed as typed: the service turns away a text that is
 * too long rather than checking a cut-off copy of it. Nothing is saved.
 */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  checkExamMaterial(user, { text: typeof body.text === "string" ? body.text : "" }),
);
