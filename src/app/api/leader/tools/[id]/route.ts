import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { updateApprovedTool, type ApprovedToolPatch } from "@/lib/services/governance";
import { handleError, type RouteContext } from "@/lib/api";

const TEXT_FIELDS = ["name", "purpose", "dataShared", "status"] as const;
const CLEARABLE_FIELDS = ["vendorUrl", "notes"] as const;

/** A text field of the body, or undefined when it is absent. */
function field(body: Record<string, unknown>, key: string): string | undefined {
  const value = body[key];
  return typeof value === "string" ? value : undefined;
}

/** A text field that an explicit null clears; undefined when it is absent. */
function clearableField(body: Record<string, unknown>, key: string): string | null | undefined {
  const value = body[key];
  if (value === null) return null;
  return typeof value === "string" ? value : undefined;
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["leader"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await readJson<Record<string, unknown>>(request);

  const notText = TEXT_FIELDS.some((key) => body[key] !== undefined && typeof body[key] !== "string");
  const notTextOrNull = CLEARABLE_FIELDS.some(
    (key) => body[key] !== undefined && body[key] !== null && typeof body[key] !== "string",
  );
  if (notText || notTextOrNull) {
    return jsonError("invalid", "Every field of a tool must be text.", 400);
  }

  // Only the fields the caller sent are changed.
  const patch: ApprovedToolPatch = {};
  if (body.name !== undefined) patch.name = field(body, "name");
  if (body.purpose !== undefined) patch.purpose = field(body, "purpose");
  if (body.dataShared !== undefined) patch.dataShared = field(body, "dataShared");
  if (body.status !== undefined) patch.status = field(body, "status");
  if (body.vendorUrl !== undefined) patch.vendorUrl = clearableField(body, "vendorUrl");
  if (body.notes !== undefined) patch.notes = clearableField(body, "notes");

  try {
    return json({ tool: updateApprovedTool(auth.user, id, patch) });
  } catch (error) {
    return handleError(error);
  }
}
