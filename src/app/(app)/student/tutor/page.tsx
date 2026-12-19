import Link from "next/link";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getDb } from "@/lib/db/connection";
import { getStudentOverview } from "@/lib/services/student";
import { dateTime } from "@/lib/format";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { Banner } from "@/components/ui/Banner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StartSessionButton } from "./StartSessionButton";

export default async function StudentTutorPage() {
  const user = await requirePageUser(["student"]);
  const { t } = await getPageContext(user);
  const overview = getStudentOverview(user);
  const allowed = overview.tutorAccess.allowed;

  const sessions = getDb()
    .prepare(
      `SELECT ts.id, s.title, ts.started_at, ts.status, ts.message_count, ts.duration_seconds
       FROM tutor_sessions ts JOIN tutor_spaces s ON s.id = ts.space_id
       WHERE ts.student_id = ? ORDER BY ts.started_at DESC LIMIT 6`,
    )
    .all(user.id) as unknown as {
    id: string;
    title: string;
    started_at: string;
    status: string;
    message_count: number;
    duration_seconds: number;
  }[];

  return (
    <>
      <PageHeader title={t("tutor.title")} description={t("tutor.chooseSpace")} />

      {!allowed && overview.tutorAccess.reason ? (
        <Banner tone="warn" className="mb-6">
          {t(`student.tutorBlocked.${overview.tutorAccess.reason}` as never)}
        </Banner>
      ) : null}

      {overview.spaces.length === 0 ? (
        <EmptyState title={t("common.noItems")} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {overview.spaces.map((space) => (
            <li key={space.id}>
              <Card className="flex h-full flex-col justify-between gap-4">
                <div>
                  <p className="font-semibold text-ink">{space.title}</p>
                  <p className="mt-1 text-sm text-ink-2">
                    {space.className} · {space.topic}
                  </p>
                  <p className="mt-2 text-sm text-ink-2">
                    {t("tutor.limit")}: {space.timeLimitMinutes} {t("common.minutes")}
                  </p>
                </div>
                <StartSessionButton spaceId={space.id} disabled={!allowed} />
              </Card>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="recent-heading" className="mt-8">
        <Card>
          <CardHeader title={<span id="recent-heading">{t("tutor.recentSessions")}</span>} />
          {sessions.length === 0 ? (
            <EmptyState title={t("common.noItems")} />
          ) : (
            <ul className="space-y-2">
              {sessions.map((session) => (
                <li key={session.id}>
                  <Link
                    href={`/student/tutor/${session.id}`}
                    className="flex min-h-11 flex-wrap items-center justify-between gap-3 rounded-md border border-line px-3 py-2 hover:bg-surface-2"
                  >
                    <span>
                      <span className="block font-medium text-ink">{session.title}</span>
                      <span className="block text-sm text-ink-2">
                        {dateTime(session.started_at)} · {t("tutor.messagesCount", { count: session.message_count })} ·{" "}
                        {Math.round(session.duration_seconds / 60)} {t("common.minutes")}
                      </span>
                    </span>
                    <StatusBadge status={session.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}
