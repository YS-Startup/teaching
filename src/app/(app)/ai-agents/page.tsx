import Link from "next/link";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { formatDate } from "@/lib/domain/dates";
import { listAgents, listRuns } from "@/lib/services/ai/agents";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { DictKey } from "@/lib/i18n/translate";

/** The agents a person may start, what each reads and may propose, and the person's own recent runs. */
export default async function AiAgentsPage() {
  const user = await requirePageUser(["teacher", "parent", "leader"]);
  const { t, locale } = await getPageContext(user);
  const agents = listAgents(user);
  const runs = listRuns(user);

  return (
    <>
      <PageHeader title={t("agents.hub.title")} description={t("agents.hub.intro")} />
      <div className="grid gap-4 sm:grid-cols-2">
        {agents.map((agent) => (
          <Card key={agent.id}>
            <CardHeader
              title={
                <Link href={`/ai-agents/${agent.id}`} className="text-brand hover:underline">
                  {t(`agents.${agent.id}.title` as DictKey)}
                </Link>
              }
              description={t(`agents.${agent.id}.intro` as DictKey)}
            />
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="font-medium text-ink">{t("agents.hub.stepsLabel")}</dt>
                <dd className="text-ink-2">{agent.tools.map((tool) => t(`feature.${tool}` as DictKey)).join(" · ")}</dd>
              </div>
              <div>
                <dt className="font-medium text-ink">{t("agents.hub.reads")}</dt>
                <dd className="text-ink-2">{t(`agents.${agent.id}.reads` as DictKey)}</dd>
              </div>
              <div>
                <dt className="font-medium text-ink">{t("agents.hub.proposes")}</dt>
                <dd className="text-ink-2">{t(`agents.${agent.id}.proposes` as DictKey)}</dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>

      <section className="mt-6" aria-labelledby="agent-runs-heading">
        <h2 id="agent-runs-heading" className="mb-3 text-lg font-semibold text-ink">
          {t("agents.hub.runs")}
        </h2>
        {runs.length === 0 ? (
          <EmptyState title={t("agents.hub.noRuns")} />
        ) : (
          <ul className="space-y-2">
            {runs.map((run) => (
              <li key={run.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface p-3">
                <div>
                  <Link href={`/ai-agents/${run.agent}?run=${run.id}`} className="font-medium text-brand hover:underline">
                    {t(`agents.${run.agent}.title` as DictKey)}
                  </Link>
                  <p className="text-sm text-ink-2">
                    {run.goal ? `${run.goal} · ` : ""}
                    {t("agents.hub.steps", { count: run.steps })} · {formatDate(run.createdAt.slice(0, 10), locale)}
                  </p>
                </div>
                <StatusBadge status={run.status} label={run.status === "done" ? t("agents.run.finished") : undefined} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
