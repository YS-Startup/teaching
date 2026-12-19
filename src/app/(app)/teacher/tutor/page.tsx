import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listTeacherClasses } from "@/lib/services/teacher";
import { listMonitor, listSpacesForTeacher } from "@/lib/services/tutor";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { MonitorTable } from "./MonitorTable";
import { SpaceForm } from "./SpaceForm";
import { SpaceToggle } from "./SpaceToggle";

export default async function TeacherTutorPage() {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const spaces = listSpacesForTeacher(user.id);
  const classes = listTeacherClasses(user.id).map((cls) => ({ id: cls.id, name: cls.name }));
  const sessions = listMonitor(user.id);

  return (
    <>
      <PageHeader title={t("nav.spaces")} />

      <section aria-labelledby="monitor-heading">
        <Card>
          <CardHeader
            title={<span id="monitor-heading">{t("teacher.monitor")}</span>}
            description={t("leader.earlyWarningNote")}
          />
          <MonitorTable initial={sessions} />
        </Card>
      </section>

      <section aria-labelledby="spaces-heading" className="mt-6">
        <Card>
          <CardHeader title={<span id="spaces-heading">{t("nav.spaces")}</span>} />
          <details className="rounded-md border border-line p-3">
            <summary className="cursor-pointer font-medium text-brand">{t("teacher.newSpace")}</summary>
            <SpaceForm classes={classes} />
          </details>

          {spaces.length === 0 ? (
            <EmptyState title={t("common.noItems")} />
          ) : (
            <ul className="mt-4 space-y-3">
              {spaces.map((space) => (
                <li key={space.id} className="rounded-md border border-line p-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink">{space.title}</p>
                      <p className="text-sm text-ink-2">
                        {space.className} · {space.topic}
                      </p>
                      <ul className="mt-2 flex flex-wrap gap-2 text-xs text-ink-2">
                        <li className="rounded bg-surface-2 px-2 py-1">
                          {t("tutor.limit")}: {space.timeLimitMinutes} {t("common.minutes")}
                        </li>
                        {space.guardrails.noDirectAnswers ? (
                          <li className="rounded bg-surface-2 px-2 py-1">{t("teacher.noDirectAnswers")}</li>
                        ) : null}
                        {space.guardrails.workedExampleAfterAttempt ? (
                          <li className="rounded bg-surface-2 px-2 py-1">{t("teacher.workedExample")}</li>
                        ) : null}
                        <li className="rounded bg-surface-2 px-2 py-1">
                          {t("teacher.hintDepth")}: {space.guardrails.maxHintLevel}
                        </li>
                        <li className="rounded bg-surface-2 px-2 py-1">
                          {space.sessionCount} {t("leader.tutorSessions")}
                        </li>
                      </ul>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={space.active ? "active" : "draft"}
                        label={space.active ? t("teacher.active") : t("teacher.paused")}
                      />
                      <SpaceToggle spaceId={space.id} active={space.active} />
                    </div>
                  </div>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-medium text-brand">{t("common.edit")}</summary>
                    <SpaceForm classes={classes} space={space} />
                  </details>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}
