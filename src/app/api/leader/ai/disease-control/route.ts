import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftDiseaseControl } from "@/lib/services/ai/tools/wellbeing";

/** Draft the measures for an infectious disease or an outbreak. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftDiseaseControl(user, { scenario: text(body.scenario, 200), notes: text(body.notes, 1000) }),
);
