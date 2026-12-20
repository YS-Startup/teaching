import { requireUser } from "@/lib/auth/user";
import { exportFormResponsesCsv } from "@/lib/services/forms";
import { handleError, type RouteContext } from "@/lib/api";

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireUser(request, ["leader", "teacher"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    const csv = exportFormResponsesCsv(auth.user, id);
    // The id comes from the URL, so only characters that are safe in a header
    // reach the file name.
    const safeId = id.replace(/[^A-Za-z0-9_-]/g, "_");
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="form-${safeId}-responses.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
