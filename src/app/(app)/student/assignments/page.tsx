import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listStudentAssignments, type StudentAssignmentView } from "@/lib/services/student";
import { score, shortDate } from "@/lib/format";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AddToCalendarLink } from "@/components/calendar/CalendarLinks";

function group(items: StudentAssignmentView[], status: StudentAssignmentView["status"]): StudentAssignmentView[] {
  return items.filter((item) => item.status === status);
}

export default async function StudentAssignmentsPage() {
  const user = await requirePageUser(["student"]);
  const { t } = await getPageContext(user);
  const assignments = listStudentAssignments(user.id);
  const sections: { status: StudentAssignmentView["status"]; items: StudentAssignmentView[] }[] = [
    { status: "assigned", items: group(assignments, "assigned") },
    { status: "submitted", items: group(assignments, "submitted") },
    { status: "graded", items: group(assignments, "graded") },
  ];

  return (
    <>
      <PageHeader title={t("nav.assignments")} />

      {assignments.length === 0 ? <EmptyState title={t("common.noItems")} /> : null}

      <div className="space-y-6">
        {sections
          .filter((section) => section.items.length > 0)
          .map((section) => (
            <section key={section.status} aria-labelledby={`heading-${section.status}`}>
              <Card>
                <CardHeader
                  title={
                    <span id={`heading-${section.status}`}>
                      {t(`status.${section.status}` as never)} ({section.items.length})
                    </span>
                  }
                />
                <ul className="space-y-2">
                  {section.items.map((assignment) => (
                    <li key={assignment.id} className="rounded-md border border-line px-3 py-2">
                      <Link
                        href={`/student/assignments/${assignment.id}`}
                        className="flex min-h-11 flex-wrap items-center justify-between gap-3 rounded-md hover:bg-surface-2"
                      >
                        <span className="min-w-0">
                          <span className="block font-medium text-ink">{assignment.title}</span>
                          <span className="block text-sm text-ink-2">
                            {assignment.className} · {t("common.due")} {shortDate(assignment.dueDate)}
                            {assignment.score !== null ? ` · ${t("common.score")} ${score(assignment.score, assignment.maxScore)}` : ""}
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          <StatusBadge status={assignment.status} />
                          <ChevronRight aria-hidden="true" className="h-5 w-5 text-ink-2" />
                        </span>
                      </Link>
                      {assignment.status === "assigned" ? (
                        <p className="mt-1">
                          <AddToCalendarLink
                            kind="assignment"
                            id={assignment.id}
                            label={t("calendar.add")}
                            itemTitle={assignment.title}
                          />
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
      </div>
    </>
  );
}
