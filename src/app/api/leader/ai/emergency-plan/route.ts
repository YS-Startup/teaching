import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftEmergencyPlan } from "@/lib/services/ai/tools/wellbeing";

/** Draft an emergency response plan for one kind of event. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftEmergencyPlan(user, { scenario: text(body.scenario, 200), notes: text(body.notes, 1000) }),
);
