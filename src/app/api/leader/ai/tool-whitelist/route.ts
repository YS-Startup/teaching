import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { reviewToolForSchool } from "@/lib/services/ai";

/** Draft the review of a tool the school is thinking of letting in. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  reviewToolForSchool(user, {
    name: text(body.name, 200),
    purpose: text(body.purpose, 200),
    dataShared: text(body.dataShared, 400),
    notes: text(body.notes, 1000),
  }),
);
