import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftFlagSpeech } from "@/lib/services/ai/tools/homeroom";

/** Draft a speech for the flag-raising ceremony. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (topic.length < 2) throw new AiFeatureError("invalid", "请填写至少 2 个字的主题。");
  return draftFlagSpeech(user, { topic, notes: text(body.notes, 2000) });
});
