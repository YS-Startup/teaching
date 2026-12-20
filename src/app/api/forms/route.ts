import { json, jsonError, readJson, requireUser } from "@/lib/auth/user";
import { createForm, listFormsForStaff, type FormInput } from "@/lib/services/forms";
import { handleError } from "@/lib/api";

/** A text field of the body, or an empty string when it is not text. */
function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  try {
    return json({ forms: listFormsForStaff(auth.user) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  const body = await readJson<Record<string, unknown>>(request);
  if (body.fields !== undefined && body.fields !== null && !Array.isArray(body.fields)) {
    return jsonError("invalid", "Fields must be a list.", 400);
  }
  const fields = Array.isArray(body.fields)
    ? body.fields.map((raw) => {
        const item = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        return { label: str(item.label), type: str(item.type), required: item.required === true };
      })
    : undefined;

  const input: FormInput = {
    title: str(body.title),
    description: body.description === undefined || body.description === null ? undefined : str(body.description),
    audience: str(body.audience),
    gradeLevel: typeof body.gradeLevel === "number" ? body.gradeLevel : null,
    classId: body.classId === undefined || body.classId === null ? null : str(body.classId),
    dueDate: str(body.dueDate),
    fields,
    status: body.status === undefined || body.status === null ? undefined : str(body.status),
  };

  try {
    return json(createForm(auth.user, input), 201);
  } catch (error) {
    return handleError(error);
  }
}
