import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { addApprovedTool, listApprovedTools } from "@/lib/services/governance";
import { handleError } from "@/lib/api";

const FIELDS = ["name", "purpose", "dataShared", "vendorUrl", "status", "notes"] as const;

/** Present and neither text nor null. */
function notTextOrNull(value: unknown): boolean {
  return value !== undefined && value !== null && typeof value !== "string";
}

/** A text field of the body; undefined when it is absent or null. */
function field(body: Record<string, unknown>, key: string): string | undefined {
  const value = body[key];
  return typeof value === "string" ? value : undefined;
}

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const retired = new URL(request.url).searchParams.get("retired");
  const includeRetired = retired === "1" || retired === "true";
  try {
    return json({ tools: listApprovedTools(auth.user.schoolId, includeRetired) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<Record<string, unknown>>(request);
  if (FIELDS.some((key) => notTextOrNull(body[key]))) {
    return jsonError("invalid", "Every field of a tool must be text.", 400);
  }
  try {
    const result = addApprovedTool(auth.user, {
      name: field(body, "name") ?? "",
      purpose: field(body, "purpose") ?? "",
      dataShared: field(body, "dataShared"),
      vendorUrl: field(body, "vendorUrl"),
      status: field(body, "status"),
      notes: field(body, "notes"),
    });
    return json(result, 201);
  } catch (error) {
    return handleError(error);
  }
}
