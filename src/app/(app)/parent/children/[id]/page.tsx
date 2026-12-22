import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getChildDetail } from "@/lib/services/parent";
import { dateTime, pct, score, shortDate } from "@/lib/format";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { StatGrid, StatTile } from "@/components/ui/StatTile";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AttendanceStrip } from "@/components/charts/AttendanceStrip";
import { AddToCalendarLink } from "@/components/calendar/CalendarLinks";
import { AbsenceForm } from "./AbsenceForm";
import { ExplainButton } from "@/components/parent/ExplainButton";
import { ChildSummary } from "@/components/parent/ChildSummary";
import { HomeActivities } from "@/components/parent/HomeActivities";
import { TermProgress } from "@/components/parent/TermProgress";
import { FeedbackTranslation } from "@/components/parent/FeedbackTranslation";
import { ConsentSwitch } from "../../ConsentSwitch";
import { todayInZone } from "@/lib/domain/dates";
import { getSchool } from "@/lib/services/school";

export default async function ParentChildPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser(["parent"]);
  const { t } = await getPageContext(user);
  const { id } = await params;
  const child = getChildDetail(user.id, id);
  if (!child) notFound();

  const labels = {
    present: t("status.present"),
    late: t("status.late"),
    absent: t("status.absent"),
    excused: t("status.excused"),
  };

  return (
    <>
      <Link href="/parent" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-brand underline underline-offset-2">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("parent.children")}
      </Link>
      <PageHeader
        title={child.child.name}
        description={`${t("common.grade")} ${child.child.gradeLevel}`}
      />

      <StatGrid>
        <StatTile
          label={t("parent.attendance")}
          value={pct(child.attendance.summary.rate)}
          caption={t("parent.days", { count: child.attendance.summary.total })}
          hero
        />
        <StatTile
          label={t("parent.tutorActivity")}
          value={`${child.tutor.minutes7d} ${t("common.minutes")}`}
          caption={t("parent.last7Days")}
        />
        <StatTile label={t("tutor.offloads")} value={String(child.tutor.offloadAttempts7d)} caption={t("parent.last7Days")} />
        <StatTile label={t("tutor.solutions")} value={String(child.tutor.solutionsShown7d)} caption={t("parent.last7Days")} />
      </StatGrid>

      <ChildSummary studentId={child.child.id} lang={user.locale} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <HomeActivities studentId={child.child.id} lang={user.locale} />
        <TermProgress studentId={child.child.id} lang={user.locale} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="attendance-heading">
          <Card>
            <CardHeader
              title={<span id="attendance-heading">{t("parent.recentDays")}</span>}
              description={`${child.attendance.summary.absent} ${t("status.absent")} · ${child.attendance.summary.excused} ${t("status.excused")} · ${child.attendance.summary.late} ${t("status.late")}`}
            />
            <AttendanceStrip records={child.attendance.recent} labels={labels} />
          </Card>
        </section>

        <section aria-labelledby="absence-heading">
          <Card>
            <CardHeader title={<span id="absence-heading">{t("parent.reportAbsence")}</span>} />
            <AbsenceForm studentId={child.child.id} defaultDate={todayInZone(getSchool(user.schoolId).timezone)} />
            {child.absenceReports.length > 0 ? (
              <ul className="mt-4 space-y-2 border-t border-line pt-3">
                {child.absenceReports.map((report) => (
                  <li key={report.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-ink">
                      {shortDate(report.date)} · {report.reason}
                    </span>
                    <StatusBadge status={report.status} />
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
        </section>
      </div>

      <section aria-labelledby="work-heading" className="mt-6">
        <Card>
          <CardHeader title={<span id="work-heading">{t("parent.work")}</span>} />
          {child.assignments.length === 0 ? (
            <EmptyState title={t("common.noItems")} />
          ) : (
            <ul className="space-y-3">
              {child.assignments.map((assignment) => (
                <li key={assignment.id} className="rounded-md border border-line p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-ink">{assignment.title}</p>
                      <p className="text-sm text-ink-2">
                        {assignment.subject} · {t("common.due")} {shortDate(assignment.dueDate)}
                        {assignment.score !== null ? ` · ${score(assignment.score, assignment.maxScore)}` : ""}
                      </p>
                    </div>
                    <StatusBadge status={assignment.status} />
                  </div>
                  {assignment.status === "assigned" ? (
                    <p className="mt-2">
                      <AddToCalendarLink
                        kind="assignment"
                        id={assignment.id}
                        label={t("calendar.add")}
                        itemTitle={assignment.title}
                      />
                    </p>
                  ) : null}
                  {assignment.aiUseNote ? (
                    <div className="mt-2 border-t border-line pt-2">
                      <p className="text-sm font-medium text-ink">{t("aiUse.statement")}</p>
                      <p className="mt-1 text-sm text-ink-2">{assignment.aiUseNote}</p>
                    </div>
                  ) : null}
                  {assignment.feedback ? (
                    <div className="mt-2 border-t border-line pt-2">
                      <p className="text-sm font-medium text-ink">{t("feedback.label")}</p>
                      <p className="mt-1 text-sm text-ink-2">{assignment.feedback}</p>
                      <ExplainButton text={assignment.feedback} />
                      <FeedbackTranslation assignmentId={assignment.id} studentId={child.child.id} />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section aria-labelledby="tutor-heading" className="mt-6">
        <Card>
          <CardHeader
            title={<span id="tutor-heading">{t("parent.tutorActivity")}</span>}
            description={t("aiInfo.dataBody")}
          />
          {child.tutor.sessions.length === 0 ? (
            <EmptyState title={t("common.noItems")} />
          ) : (
            <ul className="space-y-2">
              {child.tutor.sessions.map((session) => (
                <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
                  <span>
                    <span className="block font-medium text-ink">{session.spaceTitle}</span>
                    <span className="block text-sm text-ink-2">
                      {dateTime(session.startedAt)} · {t("tutor.messagesCount", { count: session.messageCount })} ·{" "}
                      {Math.round(session.durationSeconds / 60)} {t("common.minutes")}
                    </span>
                  </span>
                  <StatusBadge status={session.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="plan-heading">
          <Card>
            <CardHeader title={<span id="plan-heading">{t("parent.supportPlan")}</span>} />
            {child.interventions.length === 0 ? (
              <p className="text-ink-2">{t("parent.noPlan")}</p>
            ) : (
              <ul className="space-y-3">
                {child.interventions.map((plan) => (
                  <li key={plan.id} className="rounded-md border border-line p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-ink">
                        {t("leader.tier")} {plan.tier}
                      </p>
                      <StatusBadge status={plan.status} />
                    </div>
                    <p className="mt-1 text-sm text-ink">{plan.goal}</p>
                    <p className="mt-1 text-sm text-ink-2">{plan.strategy}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="consent-heading">
          <Card>
            <CardHeader
              title={<span id="consent-heading">{t("parent.consent")}</span>}
              description={t("aiInfo.off")}
            />
            <ConsentSwitch studentId={child.child.id} granted={child.consent === "granted"} />
            <p className="mt-3 text-sm text-ink-2">
              <Link href="/parent/ai-info" className="text-brand underline underline-offset-2">
                {t("aiInfo.title")}
              </Link>
            </p>
          </Card>
        </section>
      </div>
    </>
  );
}
