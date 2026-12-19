import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { publishAnnouncement } from "@/lib/services/announcements";
import { logAiAction } from "@/lib/services/audit";
import { handleError, text } from "@/lib/api";
import { isLocale, type Audience } from "@/lib/types";

const AUDIENCES: Audience[] = ["all", "parents", "teachers", "students"];

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<{
    audience?: unknown;
    title?: unknown;
    body?: unknown;
    translations?: unknown;
    aiAssisted?: unknown;
  }>(request);
  const audience = AUDIENCES.includes(body.audience as Audience) ? (body.audience as Audience) : null;
  if (!audience) return jsonError("invalid", "Choose an audience.", 400);

  const translations: Record<string, { title: string; body: string }> = {};
  if (typeof body.translations === "object" && body.translations !== null) {
    for (const [locale, value] of Object.entries(body.translations)) {
      if (!isLocale(locale) || typeof value !== "object" || value === null) continue;
      const entry = value as { title?: unknown; body?: unknown };
      const title = text(entry.title, 200);
      const textBody = text(entry.body, 4000);
      if (title && textBody) translations[locale] = { title, body: textBody };
    }
  }

  try {
    const result = publishAnnouncement(auth.user, {
      audience,
      title: text(body.title, 200),
      body: text(body.body, 4000),
      translations,
    });
    if (body.aiAssisted === true) {
      logAiAction({
        schoolId: auth.user.schoolId,
        actorId: auth.user.id,
        actorRole: auth.user.role,
        feature: "announcement",
        provider: "none",
        status: "published_by_leader",
        summary: result.id,
      });
    }
    return json(result, 201);
  } catch (error) {
    return handleError(error);
  }
}
