import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listAnnouncements } from "@/lib/services/announcements";
import { shortDate } from "@/lib/format";
import { LOCALE_NAMES, type Locale } from "@/lib/types";
import type { DictKey } from "@/lib/i18n/translate";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { AnnouncementComposer } from "./AnnouncementComposer";

export default async function LeaderAnnouncementsPage() {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const announcements = listAnnouncements(user.schoolId, "leader", 20);

  return (
    <>
      <PageHeader title={t("nav.announcements")} />
      <AnnouncementComposer />

      <section aria-labelledby="published-heading" className="mt-6">
        <Card>
          <CardHeader title={<span id="published-heading">{t("leader.publishedList")}</span>} />
          {announcements.length === 0 ? (
            <EmptyState title={t("common.noItems")} />
          ) : (
            <ul className="space-y-4">
              {announcements.map((announcement) => (
                <li key={announcement.id} className="border-b border-line pb-4 last:border-b-0">
                  <p className="font-medium text-ink">{announcement.title}</p>
                  <p className="mt-1 text-sm text-ink-2">{announcement.body}</p>
                  <p className="mt-1 text-xs text-ink-2">
                    {announcement.authorName} · {shortDate(announcement.publishedAt)} ·{" "}
                    {t(`leader.audience.${announcement.audience}` as DictKey)}
                    {Object.keys(announcement.translations).length > 0
                      ? ` · ${t("leader.translations")}: ${Object.keys(announcement.translations)
                          .map((locale) => LOCALE_NAMES[locale as Locale])
                          .join(", ")}`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}
