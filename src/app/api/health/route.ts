import { getDb } from "@/lib/db/connection";
import { getAiProvider } from "@/lib/ai/providers";

/** Liveness probe: reports the database and the active AI provider. */
export async function GET(): Promise<Response> {
  try {
    const row = getDb().prepare("SELECT COUNT(*) AS n FROM schools").get() as { n: number };
    return Response.json({ status: "ok", database: row.n > 0 ? "ready" : "empty", aiProvider: getAiProvider().name });
  } catch (error) {
    return Response.json(
      { status: "error", message: error instanceof Error ? error.message : "unknown" },
      { status: 503 },
    );
  }
}
