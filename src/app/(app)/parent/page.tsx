import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { localized } from "@/lib/i18n/translate";
import { formatDate } from "@/lib/domain/dates";
import { getParentOverview } from "@/lib/services/parent";
import { dateTime, pct, shortDate } from "@/lib/format";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { AddToCalendarLink, DownloadCalendarLink } from "@/components/calendar/CalendarLinks";

export default async function ParentDashboardPage() {
  const user = await requirePageUser(["parent"]);
  const { locale, t } = await getPageContext(user);
  const overview = getParentOverview(user);

  return (
    <>
      <PageHeader title={t("parent.title")} action={<DownloadCalendarLink label={t("calendar.all")} />} />

      <section aria-labelledby="pending-heading" className="mb-6">
        <Card>
          <CardHeader title={<span id="pending-heading">{t("pending.title")}</span>} />
          {overview.pendingActions.length === 0 ? (
            <EmptyState title={t("pending.none")} />
          ) : (
            <ul className="space-y-2">
              {overview.pendingActions.map((action) => (
                <li key={action.id}>
                  <Link
                    href={action.href}
                    className="flex min-h-11 items-center rounded-md border border-line px-3 py-2 text-brand underline underline-offset-2 hover:bg-surface-2"
                  >
                    {t(action.labelKey, action.date ? { ...action.vars, date: formatDate(action.date, locale) } : action.vars)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section aria-labelledby="children-heading">
        <h2 id="children-heading" className="mb-3 text-lg font-semibold text-ink">
          {t("parent.children")}
        </h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {overview.children.map((child) => (
            <li key={child.id}>
              <Link
                href={`/parent/children/${child.id}`}
                className="block h-full rounded-lg border border-line bg-surface p-4 hover:bg-surface-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold text-ink">{child.name}</p>
                    <p className="text-sm text-ink-2">
                      {t("common.grade")} {child.gradeLevel}
                    </p>
                  </div>
                  <ChevronRight aria-hidden="true" className="h-5 w-5 text-ink-2" />
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2">
                  <div>
                    <dt className="text-sm text-ink-2">{t("parent.attendance")}</dt>
                    <dd className="text-2xl font-semibold text-ink">{pct(child.attendanceRate)}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-ink-2">{t("parent.dueSoon")}</dt>
                    <dd className="text-2xl font-semibold text-ink">{child.dueSoon}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-ink-2">{t("parent.missing")}</dt>
                    <dd className="text-2xl font-semibold text-ink">{child.missing}</dd>
                  </div>
                </dl>
                {child.latestFeedback ? (
                  <div className="mt-4 border-t border-line pt-3">
                    <p className="text-sm font-medium text-ink">
                      {t("parent.latestFeedback")}: {child.latestFeedback.title}
                    </p>
                    <p className="mt-1 text-sm text-ink-2">{child.latestFeedback.comment}</p>
                  </div>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="announcements-heading">
          <Card>
            <CardHeader title={<span id="announcements-heading">{t("parent.announcements")}</span>} />
            {overview.announcements.length === 0 ? (
              <EmptyState title={t("common.noItems")} />
            ) : (
              <ul className="space-y-4">
                {overview.announcements.map((announcement) => {
                  const content = localized(
                    locale,
                    { title: announcement.title, body: announcement.body },
                    announcement.translations,
                  );
                  const translated = content.title !== announcement.title;
                  return (
                    <li key={announcement.id}>
                      <p className="font-medium text-ink" lang={translated ? locale : undefined}>
                        {content.title}
                      </p>
                      <p className="mt-1 text-sm text-ink-2" lang={translated ? locale : undefined}>
                        {content.body}
                      </p>
                      <p className="mt-1 text-xs text-ink-2">{shortDate(announcement.publishedAt)}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="events-heading">
          <Card>
            <CardHeader title={<span id="events-heading">{t("parent.events")}</span>} />
            {overview.events.length === 0 ? (
              <EmptyState title={t("common.noItems")} />
            ) : (
              <ul className="space-y-3">
                {overview.events.map((event) => (
                  <li key={event.id} className="border-b border-line pb-3 last:border-b-0">
                    <p className="font-medium text-ink">{event.title}</p>
                    <p className="text-sm text-ink-2">
                      {dateTime(event.startsAt)}
                      {event.location ? ` · ${event.location}` : ""}
                    </p>
                    {event.audience === "all" || event.audience === "parents" ? (
                      <p className="mt-1">
                        <AddToCalendarLink
                          kind="event"
                          id={event.id}
                          label={t("calendar.add")}
                          itemTitle={event.title}
                        />
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>
    </>
  );
}
