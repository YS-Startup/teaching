import Link from "next/link";
import { Bot, ChevronRight } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { localized } from "@/lib/i18n/translate";
import { getStudentOverview } from "@/lib/services/student";
import { pct, shortDate } from "@/lib/format";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { Banner } from "@/components/ui/Banner";
import { StatGrid, StatTile } from "@/components/ui/StatTile";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AddToCalendarLink, DownloadCalendarLink } from "@/components/calendar/CalendarLinks";
import { MeterList } from "@/components/charts/RankedBars";

export default async function StudentDashboardPage() {
  const user = await requirePageUser(["student"]);
  const { locale, t } = await getPageContext(user);
  const overview = getStudentOverview(user);
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <PageHeader
        title={t("student.hello", { name: firstName })}
        description={t("student.title")}
        action={<DownloadCalendarLink label={t("calendar.all")} />}
      />

      {!overview.tutorAccess.allowed && overview.tutorAccess.reason ? (
        <Banner tone="warn" className="mb-6">
          {t(`student.tutorBlocked.${overview.tutorAccess.reason}` as never)}
        </Banner>
      ) : null}

      <StatGrid>
        <StatTile label={t("student.dueSoon")} value={String(overview.dueSoon.length)} hero />
        <StatTile label={t("student.feedback")} value={String(overview.recentFeedback.length)} />
        <StatTile
          label={t("student.sessions7d")}
          value={String(overview.tutor.sessions7d)}
          caption={`${overview.tutor.minutes7d} ${t("common.minutes")}`}
        />
        <StatTile
          label={t("student.lessonsDone")}
          value={`${overview.literacy.completed} / ${overview.literacy.total}`}
        />
      </StatGrid>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="due-heading">
          <Card>
            <CardHeader
              title={<span id="due-heading">{t("student.dueSoon")}</span>}
              action={
                <Link href="/student/assignments" className="text-sm text-brand underline underline-offset-2">
                  {t("common.view")}
                </Link>
              }
            />
            {overview.dueSoon.length === 0 ? (
              <EmptyState title={t("common.noItems")} />
            ) : (
              <ul className="space-y-2">
                {overview.dueSoon.map((assignment) => (
                  <li key={assignment.id} className="rounded-md border border-line px-3 py-2">
                    <Link
                      href={`/student/assignments/${assignment.id}`}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-md hover:bg-surface-2"
                    >
                      <span className="min-w-0">
                        <span className="block font-medium text-ink">{assignment.title}</span>
                        <span className="block text-sm text-ink-2">
                          {assignment.className} · {t("common.due")} {shortDate(assignment.dueDate)}
                        </span>
                      </span>
                      <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-2" />
                    </Link>
                    <p className="mt-1">
                      <AddToCalendarLink
                        kind="assignment"
                        id={assignment.id}
                        label={t("calendar.add")}
                        itemTitle={assignment.title}
                      />
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="feedback-heading">
          <Card>
            <CardHeader title={<span id="feedback-heading">{t("student.feedback")}</span>} />
            {overview.recentFeedback.length === 0 ? (
              <EmptyState title={t("student.noFeedback")} />
            ) : (
              <ul className="space-y-3">
                {overview.recentFeedback.map((item) => (
                  <li key={item.assignmentId} className="rounded-md border border-line p-3">
                    <p className="font-medium text-ink">{item.title}</p>
                    <p className="mt-1 text-sm text-ink-2">{item.feedback}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="spaces-heading">
          <Card>
            <CardHeader title={<span id="spaces-heading">{t("student.spaces")}</span>} />
            {overview.spaces.length === 0 ? (
              <EmptyState title={t("common.noItems")} />
            ) : (
              <ul className="space-y-3">
                {overview.spaces.map((space) => (
                  <li key={space.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line p-3">
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{space.title}</p>
                      <p className="text-sm text-ink-2">
                        {space.className} · {t("tutor.limit")} {space.timeLimitMinutes} {t("common.minutes")}
                      </p>
                    </div>
                    <ButtonLink href="/student/tutor" variant="secondary" size="sm">
                      <Bot aria-hidden="true" className="h-4 w-4" />
                      {t("common.open")}
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="mastery-heading">
          <Card>
            <CardHeader title={<span id="mastery-heading">{t("student.mastery")}</span>} />
            <MeterList
              rows={overview.mastery.map((item) => ({
                label: item.subject,
                value: item.pct,
                display: pct(item.pct),
              }))}
            />
            <p className="mt-4 text-sm text-ink-2">
              {t("student.lessonsDone")}: {overview.literacy.completed} / {overview.literacy.total}.{" "}
              <Link href="/student/ai-literacy" className="text-brand underline underline-offset-2">
                {t("nav.aiLiteracy")}
              </Link>
            </p>
          </Card>
        </section>
      </div>

      <section aria-labelledby="announcements-heading" className="mt-8">
        <Card>
          <CardHeader title={<span id="announcements-heading">{t("student.announcements")}</span>} />
          {overview.announcements.length === 0 ? (
            <EmptyState title={t("common.noItems")} />
          ) : (
            <ul className="space-y-4">
              {overview.announcements.map((announcement) => {
                const content = localized(locale, { title: announcement.title, body: announcement.body }, announcement.translations);
                return (
                  <li key={announcement.id}>
                    <p className="font-medium text-ink">{content.title}</p>
                    <p className="mt-1 text-sm text-ink-2">{content.body}</p>
                    <p className="mt-1 text-xs text-ink-2">{shortDate(announcement.publishedAt)}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}
