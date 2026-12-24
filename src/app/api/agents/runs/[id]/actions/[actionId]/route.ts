import { aiRoute } from "@/lib/ai-route";
import { decideAction } from "@/lib/services/ai/agents";

/** Approve or reject one action an agent proposed. An approved action happens at once. */
export const POST = aiRoute<{ id: string; actionId: string }>(
  ["teacher", "parent", "leader"],
  async ({ user, params, body }) => {
    const run = decideAction(user, params.id, params.actionId, body.decision, body.payload);
    return { run };
  },
);
