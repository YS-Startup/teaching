import Link from "next/link";
import { CircleCheckBig, OctagonAlert, TriangleAlert } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getLeaderOverview } from "@/lib/services/leader";
import { listAnnouncements } from "@/lib/services/announcements";
import { pct } from "@/lib/format";
import type { DictKey } from "@/lib/i18n/translate";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { StatGrid, StatTile } from "@/components/ui/StatTile";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { LineChart } from "@/components/charts/LineChart";
import { RankedBars, SegmentedBar, type Segment } from "@/components/charts/RankedBars";
import type { GradeRow } from "@/lib/services/leader";

const FEATURES: DictKey[] = [
  "tutor",
  "lesson_plan",
  "quiz",
  "feedback",
  "improve_message",
  "translate",
  "explain",
  "announcement",
  "session_summary",
  "assignment_report",
  "feedback_check",
  "check_in",
  "child_summary",
  "differentiate",
  "support_plan",
  "session_recap",
].map((key) => `feature.${key}` as DictKey);

export default async function LeaderDashboardPage() {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const data = getLeaderOverview(user.schoolId);
  const { kpis } = data;
  const total = kpis.studentCount;

  const segments: Segment[] = [
    {
      key: "on_track",
      label: t("status.on_track"),
      value: kpis.onTrack,
      colorClass: "bg-good",
      icon: <CircleCheckBig aria-hidden="true" className="h-4 w-4 text-good" />,
    },
    {
      key: "watch",
      label: t("status.watch"),
      value: kpis.watch,
      colorClass: "bg-warn",
      icon: <TriangleAlert aria-hidden="true" className="h-4 w-4 text-warn" />,
    },
    {
      key: "concern",
      label: t("status.concern"),
      value: kpis.concern,
      colorClass: "bg-critical",
      icon: <OctagonAlert aria-hidden="true" className="h-4 w-4 text-critical" />,
    },
  ];

  const groupLabel = (group: string) =>
    group === "All students" ? t("group.all") : t(`group.${group}` as DictKey);

  const gradeColumns: Column<GradeRow>[] = [
    { key: "grade", header: t("common.grade"), render: (row) => String(row.grade) },
    { key: "students", header: t("leader.count"), render: (row) => String(row.students), align: "right" },
    { key: "attendance", header: t("leader.attendance"), render: (row) => pct(row.attendanceRate), align: "right" },
    { key: "chronic", header: t("leader.chronic"), render: (row) => pct(row.chronicAbsenceRate), align: "right" },
  ];

  return (
    <>
      <PageHeader title={t("leader.title")} description={data.school.name} />

      <StatGrid>
        <StatTile
          label={t("leader.attendance")}
          value={pct(kpis.attendanceRate)}
          caption={t("leader.studentsCount", { count: kpis.studentCount })}
          hero
        />
        <StatTile
          label={t("leader.chronic")}
          value={pct(kpis.chronicAbsenceRate)}
          caption={t("leader.studentsCount", { count: kpis.chronicallyAbsentCount })}
        />
        <StatTile label={t("leader.completion")} value={pct(kpis.completionRate)} />
        <StatTile
          label={t("leader.watchConcern")}
          value={`${kpis.watch} / ${kpis.concern}`}
          caption={`${t("status.watch")} / ${t("status.concern")}`}
        />
      </StatGrid>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <ChartFrame
          title={t("leader.trend")}
          description={t("leader.trendDesc")}
          table={{
            columns: [t("leader.week"), t("leader.rate")],
            rows: data.attendanceTrend.map((week) => [week.weekEnding, pct(week.rate, 1)]),
          }}
        >
          <LineChart
            points={data.attendanceTrend.map((week) => ({ label: week.label, value: week.rate }))}
            ariaLabel={`${t("leader.trend")}. ${t("leader.trendDesc")}`}
          />
        </ChartFrame>

        <ChartFrame
          title={t("leader.risk")}
          description={t("leader.riskDesc")}
          table={{
            columns: [t("common.status"), t("leader.count"), t("leader.share")],
            rows: segments.map((segment) => [segment.label, segment.value, pct(segment.value / Math.max(1, total))]),
          }}
        >
          <SegmentedBar segments={segments} total={total} />
        </ChartFrame>

        <ChartFrame
          title={t("leader.equity")}
          description={t("leader.equityDesc")}
          table={{
            columns: [t("leader.count"), t("leader.chronic"), t("leader.attendance"), t("leader.reviewedNoAction")],
            rows: data.equity.map((row) => [
              groupLabel(row.group),
              pct(row.chronicAbsenceRate, 1),
              pct(row.attendanceRate, 1),
              row.reviewedNoAction,
            ]),
          }}
        >
          <RankedBars
            max={Math.max(...data.equity.map((row) => row.chronicAbsenceRate), 0.1)}
            rows={data.equity.map((row) => ({
              label: groupLabel(row.group),
              value: row.chronicAbsenceRate,
              display: pct(row.chronicAbsenceRate),
              detail: `${groupLabel(row.group)}: ${t("leader.studentsCount", { count: row.students })}`,
            }))}
          />
        </ChartFrame>

        <ChartFrame
          title={t("leader.aiUse")}
          description={t("leader.aiUseDesc")}
          table={{
            columns: [t("leader.auditFeature"), t("leader.actions")],
            rows: data.aiUse.map((row) => [t(`feature.${row.feature}` as DictKey), row.count]),
          }}
        >
          <RankedBars
            rows={data.aiUse.map((row) => ({
              label: t(`feature.${row.feature}` as DictKey),
              value: row.count,
              display: String(row.count),
            }))}
          />
        </ChartFrame>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="grades-heading">
          <Card>
            <CardHeader title={<span id="grades-heading">{t("leader.grades")}</span>} />
            <DataTable caption={t("leader.grades")} columns={gradeColumns} rows={data.grades} rowKey={(row) => String(row.grade)} />
          </Card>
        </section>

        <section aria-labelledby="status-heading">
          <Card>
            <CardHeader title={<span id="status-heading">{t("leader.tutorStats")}</span>} />
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm text-ink-2">{t("leader.tutorSessions")}</dt>
                <dd className="text-2xl font-semibold text-ink">{kpis.tutorSessions7d}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("leader.activeStudents")}</dt>
                <dd className="text-2xl font-semibold text-ink">{kpis.studentsUsingTutor7d}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("leader.solutionsRate")}</dt>
                <dd className="text-2xl font-semibold text-ink">{pct(kpis.solutionsShownRate)}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("leader.offloadsPerSession")}</dt>
                <dd className="text-2xl font-semibold text-ink">{kpis.offloadAttemptsPerSession.toFixed(1)}</dd>
              </div>
            </dl>
            <div className="mt-4 space-y-2 border-t border-line pt-4">
              <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
                <StatusBadge status={data.alerts.highOpen > 0 ? "high" : "good"} label={t("leader.highAlerts", { count: data.alerts.highOpen })} />
                <Link href="/leader/safety" className="text-brand underline underline-offset-2">
                  {t("leader.openAlerts", { count: data.alerts.open })}
                </Link>
              </p>
              <p className="text-sm text-ink-2">
                <Link href="/leader/early-warning" className="text-brand underline underline-offset-2">
                  {t("leader.plansActive", { count: data.interventions.active })}
                </Link>
              </p>
            </div>
          </Card>
        </section>
      </div>

      <section aria-labelledby="announcements-heading" className="mt-8">
        <Card>
          <CardHeader
            title={<span id="announcements-heading">{t("leader.publishedList")}</span>}
            action={
              <Link href="/leader/announcements" className="text-sm text-brand underline underline-offset-2">
                {t("leader.publish")}
              </Link>
            }
          />
          <ul className="space-y-3">
            {listAnnouncements(user.schoolId, "leader", 3).map((announcement) => (
              <li key={announcement.id} className="border-b border-line pb-3 last:border-b-0">
                <p className="font-medium text-ink">{announcement.title}</p>
                <p className="text-sm text-ink-2">
                  {announcement.authorName} · {Object.keys(announcement.translations).length} {t("leader.translations")}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </>
  );
}
