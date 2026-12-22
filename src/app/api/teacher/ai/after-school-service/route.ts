import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai";
import { draftAfterSchoolService } from "@/lib/services/ai/tools/home-school";

/** Draft an after-school service programme. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const topic = text(body.topic, 200);
  if (!topic) throw new AiFeatureError("invalid", "请填写课后服务的主题。");
  return draftAfterSchoolService(user, { topic, notes: text(body.notes, 2000) });
});
