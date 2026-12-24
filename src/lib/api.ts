import { jsonError } from "@/lib/auth/user";

export interface RouteContext<T extends Record<string, string> = { id: string }> {
  params: Promise<T>;
}

/**
 * Map a thrown domain error to an HTTP response.
 * Domain errors carry a `code`; anything else is a bug and becomes a 500.
 */
export function handleError(error: unknown): Response {
  const code = (error as { code?: unknown })?.code;
  const name = (error as { name?: unknown })?.name;
  const message = error instanceof Error ? error.message : "Unexpected error.";

  if (name === "ValidationError") return jsonError("invalid", message, 400);

  if (typeof code === "string") {
    switch (code) {
      case "not_found":
        return jsonError("not_found", message, 404);
      case "forbidden":
        return jsonError("forbidden", message, 403);
      case "invalid":
        return jsonError("invalid", message, 400);
      case "already_submitted":
      case "session_closed":
      case "form_closed":
      case "already_decided":
      case "agent_busy":
        return jsonError(code, message, 409);
      case "ai_disabled":
      case "grade_disabled":
      case "consent_required":
      case "space_inactive":
      case "not_enrolled":
        return jsonError(code, message, 403);
      case "rate_limited":
        return jsonError(code, message, 429);
      default:
        return jsonError(code, message, 400);
    }
  }
  console.error("[api] unhandled error", error);
  return jsonError("internal", "Something went wrong.", 500);
}

export function text(value: unknown, max = 4000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
