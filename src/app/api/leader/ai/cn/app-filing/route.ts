import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftAppFiling } from "@/lib/services/ai";

/** Draft the list of materials for filing an education app. Nothing is saved or filed. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftAppFiling(user, { name: text(body.name, 200), purpose: text(body.purpose, 200), notes: text(body.notes, 1000) }),
);
