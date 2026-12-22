import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftAiLabeling } from "@/lib/services/ai";

/** Draft the scheme for labelling AI-generated content. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftAiLabeling(user, { notes: text(body.notes, 1000) }),
);
