import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftAlgorithmFiling } from "@/lib/services/ai";

/** Draft the materials for filing the platform's algorithm. Nothing is saved or filed. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftAlgorithmFiling(user, {
    name: text(body.name, 200),
    purpose: text(body.purpose, 200),
    notes: text(body.notes, 1000),
  }),
);
