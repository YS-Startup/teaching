import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listChildren } from "@/lib/services/parent";
import { listTeacherClasses } from "@/lib/services/teacher";
import { listTeacherAssignments, listTeacherStudents } from "@/lib/services/ai";
import { getRun, listAgents } from "@/lib/services/ai/agents";
import { getSystem } from "@/lib/domain/systems";
import { getSchool } from "@/lib/services/school";
import { AgentStudio } from "@/components/ai/agents/AgentStudio";
import { TOOL_DESCRIPTORS } from "@/components/ai/tools";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import type { DictKey } from "@/lib/i18n/translate";

/** One agent: what it reads and may propose, the form that starts a run, and the run itself. */
export default async function AgentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ run?: string }>;
}) {
  const user = await requirePageUser(["teacher", "parent", "leader"]);
  const { t } = await getPageContext(user);
  const { id } = await params;
  const agent = listAgents(user).find((entry) => entry.id === id);
  if (!agent) notFound();

  const { run: runId } = await searchParams;
  let initialRun = null;
  if (runId) {
    try {
      initialRun = getRun(user, runId);
    } catch {
      // A run that is not this person's, or is gone, is a page that is not found.
      notFound();
    }
  }

  // Only the tools this agent can call are sent to the page.
  const descriptors = Object.fromEntries(
    agent.tools.filter((tool) => TOOL_DESCRIPTORS[tool]).map((tool) => [tool, TOOL_DESCRIPTORS[tool]]),
  );
  const lang = getSystem(getSchool(user.schoolId).policy.system).language;

  return (
    <>
      <PageHeader
        title={t(`agents.${agent.id}.title` as DictKey)}
        description={t(`agents.${agent.id}.intro` as DictKey)}
        action={
          <ButtonLink href="/ai-agents" variant="secondary" size="sm">
            {t("agents.hub.back")}
          </ButtonLink>
        }
      />
      <dl className="mb-4 space-y-1 text-sm">
        <div>
          <dt className="inline font-medium text-ink">{t("agents.hub.reads")}: </dt>
          <dd className="inline text-ink-2">{t(`agents.${agent.id}.reads` as DictKey)}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-ink">{t("agents.hub.proposes")}: </dt>
          <dd className="inline text-ink-2">{t(`agents.${agent.id}.proposes` as DictKey)}</dd>
        </div>
      </dl>
      <AgentStudio
        agent={agent}
        descriptors={descriptors}
        lang={lang}
        classes={user.role === "teacher" ? listTeacherClasses(user.id).map((cls) => ({ id: cls.id, name: cls.name })) : []}
        assignments={user.role === "teacher" ? listTeacherAssignments(user.id) : []}
        students={user.role === "teacher" ? listTeacherStudents(user.id) : []}
        children={user.role === "parent" ? listChildren(user.id).map((child) => ({ id: child.id, name: child.name })) : []}
        initialRun={initialRun}
      />
    </>
  );
}
