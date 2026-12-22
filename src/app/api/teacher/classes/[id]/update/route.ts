import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { sendClassUpdate } from "@/lib/services/ai";

/**
 * Send a class update the teacher has read and edited to the primary
 * guardian of every student in the class. Returns how many were sent.
 */
export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params, body }) => {
  const texts = (typeof body.body === "object" && body.body !== null ? body.body : {}) as Record<string, unknown>;
  return sendClassUpdate(user, params.id, {
    subject: text(body.subject, 200),
    body: { en: text(texts.en, 4000), es: text(texts.es, 4000), zh: text(texts.zh, 4000) },
  });
});
