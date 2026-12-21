import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { canViewSession, getSessionRow, getSessionView } from "@/lib/services/tutor";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Transcript } from "@/components/tutor/Transcript";
import { TeacherJoin } from "./TeacherJoin";
import { SessionSummary } from "./SessionSummary";

export default async function TeacherSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const { sessionId } = await params;
  const row = getSessionRow(sessionId);
  // A teacher sees only sessions in their own classes.
  if (!row || !canViewSession(user, row)) notFound();
  const session = getSessionView(sessionId);
  if (!session) notFound();

  return (
    <>
      <Link href="/teacher/tutor" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-brand underline underline-offset-2">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("nav.spaces")}
      </Link>
      <PageHeader
        title={session.studentName}
        description={`${session.spaceTitle} · ${session.className}`}
        action={<StatusBadge status={session.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-labelledby="transcript-heading" className="lg:col-span-2">
          <Card>
            <CardHeader title={<span id="transcript-heading">{t("tutor.transcript")}</span>} />
            <Transcript
              messages={session.messages}
              labels={{
                student: t("tutor.student"),
                teacher: t("tutor.teacher"),
                tutor: `${t("app.name")} · AI`,
                conversation: t("tutor.transcript"),
                recap: `${t("app.name")} · AI · ${t("ai.recap")}`,
              }}
            />
          </Card>
        </section>

        <section aria-labelledby="session-heading">
          <Card>
            <CardHeader title={<span id="session-heading">{t("common.details")}</span>} />
            <dl className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-sm text-ink-2">{t("tutor.messages")}</dt>
                <dd className="text-xl font-semibold text-ink">{session.messageCount}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("tutor.offloads")}</dt>
                <dd className="text-xl font-semibold text-ink">{session.offloadAttempts}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("tutor.solutions")}</dt>
                <dd className="text-xl font-semibold text-ink">{session.solutionsShown}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("common.minutes")}</dt>
                <dd className="text-xl font-semibold text-ink">{Math.round(session.durationSeconds / 60)}</dd>
              </div>
            </dl>
            {session.status === "active" ? (
              <div className="mt-4 border-t border-line pt-4">
                <TeacherJoin sessionId={session.id} />
              </div>
            ) : null}
            <SessionSummary sessionId={session.id} />
          </Card>
        </section>
      </div>
    </>
  );
}
