import { json, readJson, requireUser } from "@/lib/auth/user";
import { listContacts, listMessages, sendMessage } from "@/lib/services/messages";
import { handleError, text } from "@/lib/api";
import { isLocale } from "@/lib/types";

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher", "parent", "leader"]);
  if (!auth.ok) return auth.response;
  try {
    return json({ messages: listMessages(auth.user), contacts: listContacts(auth.user) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher", "parent", "leader"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{
    recipientId?: unknown;
    studentId?: unknown;
    subject?: unknown;
    body?: unknown;
    translatedBody?: unknown;
    targetLocale?: unknown;
    aiAssisted?: unknown;
    bodyLocale?: unknown;
  }>(request);
  try {
    const result = sendMessage(auth.user, {
      recipientId: typeof body.recipientId === "string" ? body.recipientId : "",
      studentId: typeof body.studentId === "string" ? body.studentId : null,
      subject: text(body.subject, 200),
      body: text(body.body, 4000),
      translatedBody: typeof body.translatedBody === "string" ? text(body.translatedBody, 4000) : null,
      targetLocale: isLocale(body.targetLocale) ? body.targetLocale : null,
      aiAssisted: body.aiAssisted === true,
      bodyLocale: isLocale(body.bodyLocale) ? body.bodyLocale : null,
    });
    return json(result, 201);
  } catch (error) {
    return handleError(error);
  }
}
