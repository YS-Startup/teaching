import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftSchoolGroupPlan } from "@/lib/services/ai/tools/region";

/** Draft the plan a school group agrees on. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) => draftSchoolGroupPlan(user, { notes: text(body.notes, 1000) }));
