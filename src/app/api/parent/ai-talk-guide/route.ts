import { aiRoute } from "@/lib/ai-route";
import { draftAiTalkGuide } from "@/lib/services/ai";

/** Conversation starters about AI, from the school's approved-use statement. Nothing is saved. */
export const POST = aiRoute(["parent"], async ({ user }) => draftAiTalkGuide(user));
