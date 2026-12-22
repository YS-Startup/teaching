import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bot, FileText } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getClassDetail } from "@/lib/services/teacher";
import { pct, score, shortDate } from "@/lib/format";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AiLabel } from "@/components/ui/Card";
import { AddToCalendarLink } from "@/components/calendar/CalendarLinks";
import { AssignmentReport } from "@/components/ai/AssignmentReport";
import { AssignmentStudio } from "@/components/ai/AssignmentStudio";
import { StudentStudio } from "@/components/ai/StudentStudio";
import { ClassAiUse } from "@/components/ai/ClassAiUse";
import { StarterLevel } from "@/components/ai/StarterLevel";
import type { ClassAssignmentView, ClassStudentView } from "@/lib/services/teacher";

export default async function TeacherClassPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const { id } = await params;
  const detail = getClassDetail(user.id, id);
  if (!detail) notFound();

  const studentColumns: Column<ClassStudentView>[] = [
    { key: "name", header: t("teacher.name"), render: (row) => <span className="font-medium text-ink">{row.name}</span> },
    { key: "attendance", header: t("teacher.attendance"), render: (row) => pct(row.attendanceRate) },
    { key: "completion", header: t("teacher.completion"), render: (row) => pct(row.completionRate) },
    { key: "average", header: t("teacher.average"), render: (row) => (row.averagePct === null ? "–" : pct(row.averagePct)) },
    { key: "status", header: t("common.status"), render: (row) => <StatusBadge status={row.level} /> },
    {
      key: "factors",
      header: t("leader.factors"),
      render: (row) =>
        row.factors.length === 0 ? (
          <span className="text-ink-2">–</span>
        ) : (
          <ul className="space-y-1">
            {row.factors.map((factor) => (
              <li key={factor.id} className="text-sm text-ink-2">
                <span className="font-medium text-ink">{factor.label}:</span> {factor.detail}
              </li>
            ))}
          </ul>
        ),
    },
    {
      key: "session",
      header: t("teacher.monitor"),
      render: (row) =>
        row.activeSessionId ? (
          <Link href={`/teacher/tutor/${row.activeSessionId}`} className="text-brand underline underline-offset-2">
            {t("common.open")}
          </Link>
        ) : (
          <span className="text-ink-2">–</span>
        ),
    },
  ];

  const assignmentColumns: Column<ClassAssignmentView>[] = [
    {
      key: "title",
      header: t("teacher.title2"),
      render: (row) => (
        <span className="font-medium text-ink">
          {row.title}{" "}
          {row.aiGenerated ? <AiLabel>{t("common.aiDraft")}</AiLabel> : null}
        </span>
      ),
    },
    { key: "due", header: t("common.due"), render: (row) => shortDate(row.dueDate) },
    { key: "status", header: t("common.status"), render: (row) => <StatusBadge status={row.status} /> },
    {
      key: "submitted",
      header: t("teacher.submitted"),
      render: (row) => `${row.submitted} / ${row.assigned}`,
      align: "right",
    },
    { key: "graded", header: t("status.graded"), render: (row) => String(row.graded), align: "right" },
    {
      key: "coaching",
      header: t("starter.teacher.label"),
      render: (row) =>
        row.status === "published" ? (
          <StarterLevel key={`${row.id}:${row.starterLevel}`} assignmentId={row.id} level={row.starterLevel} />
        ) : (
          <span className="text-ink-2">–</span>
        ),
    },
    {
      key: "calendar",
      header: t("calendar.add"),
      render: (row) =>
        row.status === "published" ? (
          <AddToCalendarLink kind="assignment" id={row.id} label={t("calendar.add")} itemTitle={row.title} />
        ) : (
          <span className="text-ink-2">–</span>
        ),
    },
  ];

  return (
    <>
      <Link href="/teacher" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-brand underline underline-offset-2">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("teacher.classes")}
      </Link>
      <PageHeader
        title={detail.class.name}
        description={`${detail.class.subject} · ${t("common.grade")} ${detail.class.gradeLevel}${
          detail.class.room ? ` · ${detail.class.room}` : ""
        }`}
        action={
          <Link
            href={`/teacher/classes/${detail.class.id}/handoff`}
            className="inline-flex min-h-11 items-center gap-2 text-sm text-brand underline underline-offset-2"
          >
            <FileText aria-hidden="true" className="h-4 w-4" />
            {t("handoff.title")}
          </Link>
        }
      />

      <section aria-labelledby="roster-heading">
        <Card>
          <CardHeader
            title={<span id="roster-heading">{t("teacher.roster")}</span>}
            description={t("leader.earlyWarningNote")}
          />
          <DataTable
            caption={t("teacher.roster")}
            columns={studentColumns}
            rows={detail.students}
            rowKey={(row) => row.id}
            empty={<EmptyState title={t("common.noItems")} />}
          />
          <StudentStudio
            classId={detail.class.id}
            students={detail.students.map((student) => ({ id: student.id, name: student.name }))}
          />
        </Card>
      </section>

      <section aria-labelledby="assignments-heading" className="mt-6">
        <Card>
          <CardHeader
            title={<span id="assignments-heading">{t("teacher.assignments")}</span>}
            action={
              <Link href="/teacher/planner" className="text-sm text-brand underline underline-offset-2">
                {t("teacher.newAssignment")}
              </Link>
            }
          />
          <p className="mb-3 text-sm text-ink-2">{t("starter.teacher.hint")}</p>
          <DataTable
            caption={t("teacher.assignments")}
            columns={assignmentColumns}
            rows={detail.assignments}
            rowKey={(row) => row.id}
            empty={<EmptyState title={t("common.noItems")} />}
          />
          <AssignmentReport
            assignments={detail.assignments.map((assignment) => ({
              id: assignment.id,
              title: assignment.title,
              submitted: assignment.submitted,
              assigned: assignment.assigned,
            }))}
          />
          <AssignmentStudio
            classId={detail.class.id}
            className={detail.class.name}
            assignments={detail.assignments.map((assignment) => ({
              id: assignment.id,
              title: assignment.title,
              status: assignment.status,
              submitted: assignment.submitted,
              assigned: assignment.assigned,
            }))}
          />
        </Card>
      </section>

      <section aria-labelledby="spaces-heading" className="mt-6">
        <Card>
          <CardHeader
            title={<span id="spaces-heading">{t("nav.spaces")}</span>}
            action={
              <Link href="/teacher/tutor" className="text-sm text-brand underline underline-offset-2">
                {t("common.view")}
              </Link>
            }
          />
          {detail.spaces.length === 0 ? (
            <EmptyState title={t("common.noItems")} />
          ) : (
            <ul className="space-y-2">
              {detail.spaces.map((space) => (
                <li key={space.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line px-3 py-2">
                  <span className="flex items-center gap-2">
                    <Bot aria-hidden="true" className="h-4 w-4 text-brand" />
                    <span className="font-medium text-ink">{space.title}</span>
                  </span>
                  <StatusBadge status={space.active ? "active" : "draft"} label={space.active ? t("teacher.active") : t("teacher.paused")} />
                </li>
              ))}
            </ul>
          )}
          <ClassAiUse classId={detail.class.id} />
        </Card>
      </section>
    </>
  );
}
