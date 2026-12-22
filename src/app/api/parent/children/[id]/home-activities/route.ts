import { aiRoute } from "@/lib/ai-route";
import { draftHomeActivities } from "@/lib/services/ai";

/** Three activities for home, tied to the child's current work. Nothing is saved. */
export const POST = aiRoute<{ id: string }>(["parent"], async ({ user, params }) =>
  draftHomeActivities(user, params.id),
);
