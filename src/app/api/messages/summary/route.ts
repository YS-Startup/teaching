import { aiRoute } from "@/lib/ai-route";
import { summarizeMessageThread } from "@/lib/services/ai";

/** The reader's recent messages with the school: what was agreed, what is to do, what is open. */
export const POST = aiRoute(["parent", "teacher"], async ({ user }) => summarizeMessageThread(user));
