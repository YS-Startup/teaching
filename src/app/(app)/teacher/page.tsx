import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getTeacherOverview } from "@/lib/services/teacher";
import { pct, relativeTime } from "@/lib/format";
import type { DictKey } from "@/lib/i18n/translate";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { StatGrid, StatTile } from "@/components/ui/StatTile";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function TeacherDashboardPage() {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const overview = getTeacherOverview(user);

  return (
    <>
      <PageHeader title={t("teacher.title")} />

      <StatGrid>
        <StatTile label={t("teacher.classes")} value={String(overview.classes.length)} hero />
        <StatTile label={t("teacher.reviewQueue")} value={String(overview.reviewQueue.length)} />
        <StatTile label={t("teacher.helpRequests")} value={String(overview.helpRequests.length)} />
        <StatTile label={t("teacher.monitor")} value={String(overview.tutor.activeSessions)} />
      </StatGrid>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="review-heading">
          <Card>
            <CardHeader
              title={<span id="review-heading">{t("teacher.reviewQueue")}</span>}
              action={
                <Link href="/teacher/grading" className="text-sm text-brand underline underline-offset-2">
                  {t("common.view")}
                </Link>
              }
            />
            {overview.reviewQueue.length === 0 ? (
              <EmptyState title={t("common.noItems")} />
            ) : (
              <ul className="space-y-2">
                {overview.reviewQueue.slice(0, 6).map((item) => (
                  <li key={item.submissionId}>
                    <Link
                      href={`/teacher/grading/${item.submissionId}`}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-line px-3 py-2 hover:bg-surface-2"
                    >
                      <span className="min-w-0">
                        <span className="block font-medium text-ink">
                          {item.studentName} · {item.assignmentTitle}
                        </span>
                        <span className="block truncate text-sm text-ink-2">{item.aiDraft}</span>
                      </span>
                      <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-2" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="help-heading">
          <Card>
            <CardHeader
              title={<span id="help-heading">{t("teacher.helpRequests")}</span>}
              action={
                <Link href="/teacher/tutor" className="text-sm text-brand underline underline-offset-2">
                  {t("common.view")}
                </Link>
              }
            />
            {overview.helpRequests.length === 0 ? (
              <EmptyState title={t("common.noItems")} />
            ) : (
              <ul className="space-y-2">
                {overview.helpRequests.map((item) => (
                  <li key={item.sessionId}>
                    <Link
                      href={`/teacher/tutor/${item.sessionId}`}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-line px-3 py-2 hover:bg-surface-2"
                    >
                      <span>
                        <span className="block font-medium text-ink">{item.studentName}</span>
                        <span className="block text-sm text-ink-2">
                          {item.spaceTitle} · {relativeTime(item.lastActivityAt)}
                        </span>
                      </span>
                      <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-2" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="alerts-heading">
          <Card>
            <CardHeader title={<span id="alerts-heading">{t("teacher.alerts")}</span>} />
            {overview.alerts.length === 0 ? (
              <EmptyState title={t("common.noItems")} />
            ) : (
              <ul className="space-y-3">
                {overview.alerts.map((alert) => (
                  <li key={alert.id} className="rounded-md border border-line p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={alert.severity} label={alert.severity === "high" ? "High" : "Low"} />
                      <span className="font-medium text-ink">{alert.studentName}</span>
                      <span className="text-sm text-ink-2">{t(`alert.${alert.category}` as DictKey)}</span>
                    </div>
                    <p className="mt-2 text-sm text-ink-2">“{alert.excerpt}”</p>
                    <p className="mt-1 text-xs text-ink-2">{relativeTime(alert.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="tutor-heading">
          <Card>
            <CardHeader title={<span id="tutor-heading">{t("teacher.tutorUse")}</span>} />
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm text-ink-2">{t("leader.tutorSessions")}</dt>
                <dd className="text-2xl font-semibold text-ink">{overview.tutor.sessions7d}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("common.minutes")}</dt>
                <dd className="text-2xl font-semibold text-ink">{overview.tutor.minutes7d}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("tutor.offloads")}</dt>
                <dd className="text-2xl font-semibold text-ink">{overview.tutor.offloadAttempts7d}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("tutor.solutions")}</dt>
                <dd className="text-2xl font-semibold text-ink">{overview.tutor.solutionsShown7d}</dd>
              </div>
            </dl>
          </Card>
        </section>
      </div>

      <section aria-labelledby="classes-heading" className="mt-8">
        <h2 id="classes-heading" className="mb-3 text-lg font-semibold text-ink">
          {t("teacher.classes")}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {overview.classes.map((cls) => (
            <li key={cls.id}>
              <Link href={`/teacher/classes/${cls.id}`} className="block rounded-lg border border-line bg-surface p-4 hover:bg-surface-2">
                <p className="font-semibold text-ink">{cls.name}</p>
                <p className="mt-1 text-sm text-ink-2">
                  {cls.studentCount} {t("teacher.students")} · {pct(cls.completionRate)} {t("teacher.submitted")}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusBadge status="on_track" label={`${cls.onTrack} ${t("status.on_track")}`} />
                  {cls.watch > 0 ? <StatusBadge status="watch" label={`${cls.watch} ${t("status.watch")}`} /> : null}
                  {cls.concern > 0 ? <StatusBadge status="concern" label={`${cls.concern} ${t("status.concern")}`} /> : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
