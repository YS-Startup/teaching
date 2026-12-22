import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { AiFeatureError } from "@/lib/services/ai/core";
import { draftPoetryTeaching } from "@/lib/services/ai/tools/chinese";

/** Draft a teaching plan for a poem, from its title or its lines. Nothing is saved or published. */
export const POST = aiRoute(["teacher"], async ({ user, body }) => {
  const classId = text(body.classId, 60);
  const poem = text(body.text, 6000);
  if (!classId || !poem) throw new AiFeatureError("invalid", "请选择班级并粘贴诗的题目或诗句。");
  return draftPoetryTeaching(user, { classId, text: poem, notes: text(body.notes, 1000) });
});
