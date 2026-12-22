import { handleError } from "@/lib/api";
import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import type { Role, User } from "@/lib/types";

/**
 * The shape of an AI route. One helper gives every AI endpoint the same
 * order: the session and role are checked, the request is counted against
 * the person's limit, the body is parsed, the service runs, and a thrown
 * domain error becomes a response with the right status.
 */
export interface AiRequest<P extends Record<string, string>> {
  user: User;
  /** The parsed JSON body, or an empty object when there was none. */
  body: Record<string, unknown>;
  params: P;
}

const WINDOW_MS = 10 * 60 * 1000;
const DEFAULT_LIMIT = 60;
const usage = new Map<string, number[]>();

/** Requests one person may make in the window. Set with AI_RATE_LIMIT_PER_10_MIN. */
function limitPerWindow(): number {
  const configured = Number(process.env.AI_RATE_LIMIT_PER_10_MIN);
  return Number.isInteger(configured) && configured > 0 ? configured : DEFAULT_LIMIT;
}

export class AiRateLimitError extends Error {
  readonly code = "rate_limited";
  constructor() {
    super("Too many AI requests. Wait a few minutes and try again.");
    this.name = "AiRateLimitError";
  }
}

/**
 * A per-person limit on AI requests, so that a stuck client or a shared
 * device cannot run up a provider bill. The count is kept in memory, so it
 * holds per server process and resets when the server restarts.
 */
function countRequest(userId: string): void {
  const now = Date.now();
  const recent = (usage.get(userId) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= limitPerWindow()) {
    usage.set(userId, recent);
    throw new AiRateLimitError();
  }
  recent.push(now);
  usage.set(userId, recent);
}

/** Forget the counts. Used by tests. */
export function resetAiRateLimit(): void {
  usage.clear();
}

/**
 * Build a POST handler for an AI feature.
 *
 *   export const POST = aiRoute(["teacher"], async ({ user, body }) => ...);
 *   export const POST = aiRoute<{ id: string }>(["teacher"], async ({ user, params }) => ...);
 *   export const PATCH = aiRoute(["teacher"], handler, "PATCH");
 */
export function aiRoute<P extends Record<string, string> = Record<string, never>>(
  roles: Role[],
  handler: (request: AiRequest<P>) => Promise<unknown>,
  method = "POST",
): (request: Request, context?: { params: Promise<P> }) => Promise<Response> {
  return async (request, context) => {
    const auth = requireUser(request, roles);
    if (!auth.ok) return auth.response;
    if (request.method !== method) return jsonError("method_not_allowed", `Use ${method} for this address.`, 405);
    try {
      countRequest(auth.user.id);
      const parsed = await readJson(request);
      const body = parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
      const params = context ? await context.params : ({} as P);
      return json(await handler({ user: auth.user, body, params }));
    } catch (error) {
      return handleError(error);
    }
  };
}
