import { aiRoute } from "@/lib/ai-route";
import { handleError, text } from "@/lib/api";
import { json, requireUser } from "@/lib/auth/user";
import { listAgents, listRuns, startRun } from "@/lib/services/ai/agents";

/** The agents a person may start and their own recent runs. */
export async function GET(request: Request): Promise<Response> {
  const auth = requireUser(request, ["teacher", "parent", "leader"]);
  if (!auth.ok) return auth.response;
  try {
    return json({ agents: listAgents(auth.user), runs: listRuns(auth.user) });
  } catch (error) {
    return handleError(error);
  }
}

/** Start a run: the plan is made here, and each later request takes one step. */
export const POST = aiRoute(["teacher", "parent", "leader"], async ({ user, body }) => {
  const run = await startRun(user, {
    agent: text(body.agent, 60),
    classId: text(body.classId, 60),
    assignmentId: text(body.assignmentId, 60),
    studentId: text(body.studentId, 60),
    topic: text(body.topic, 200),
    notes: text(body.notes, 1000),
    scenario: text(body.scenario, 200),
  });
  return { run };
});
