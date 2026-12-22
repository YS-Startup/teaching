import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftFoodSafety } from "@/lib/services/ai/tools/wellbeing";

/** Review a menu, or a concern about the food, for nutrition and safety. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) => draftFoodSafety(user, { menu: text(body.menu, 6000) }));
