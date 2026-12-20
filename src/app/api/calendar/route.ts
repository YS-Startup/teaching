import { jsonError, requireUser } from "@/lib/auth/user";
import { handleError } from "@/lib/api";
import { buildIcs } from "@/lib/domain/calendar";
import { CalendarError, calendarEntryForUser, calendarForUser } from "@/lib/services/calendar";
import { getSchool } from "@/lib/services/school";
import { ROLES } from "@/lib/types";

function icsResponse(body: string, filename: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ROLES);
  if (!auth.ok) return auth.response;
  try {
    const query = new URL(request.url).searchParams;
    const hasEvent = query.has("event");
    const hasAssignment = query.has("assignment");
    if (hasEvent && hasAssignment) {
      throw new CalendarError("invalid", "Ask for one event or one assignment, not both.");
    }

    const school = getSchool(auth.user.schoolId);
    const now = new Date();

    if (hasEvent || hasAssignment) {
      const kind = hasEvent ? "event" : "assignment";
      const entry = calendarEntryForUser(auth.user, kind, query.get(kind) ?? "");
      if (!entry) return jsonError("not_found", "That item is not on your calendar.", 404);
      const body = buildIcs(school.name, [entry], school.timezone, now);
      return icsResponse(body, hasEvent ? "brightpath-event.ics" : "brightpath-assignment.ics");
    }

    const calendar = calendarForUser(auth.user);
    return icsResponse(buildIcs(calendar.name, calendar.entries, school.timezone, now), "brightpath.ics");
  } catch (error) {
    return handleError(error);
  }
}
