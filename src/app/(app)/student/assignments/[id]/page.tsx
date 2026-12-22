import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheckBig, CircleHelp, OctagonAlert } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getAssignmentForStudent } from "@/lib/services/student";
import { score, shortDate } from "@/lib/format";
import { Banner } from "@/components/ui/Banner";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AssignmentForm } from "./AssignmentForm";

export default async function StudentAssignmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser(["student"]);
  const { t } = await getPageContext(user);
  const { id } = await params;
  const assignment = getAssignmentForStudent(user.id, id);
  if (!assignment) notFound();

  const submitted = assignment.submission.status !== "assigned";
  const breakdown = new Map(assignment.submission.breakdown?.map((item) => [item.questionId, item.correct]) ?? []);

  return (
    <>
      <Link href="/student/assignments" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-brand underline underline-offset-2">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("nav.assignments")}
      </Link>
      <PageHeader
        title={assignment.title}
        description={`${assignment.className} · ${t("common.due")} ${shortDate(assignment.dueDate)}`}
        action={<StatusBadge status={assignment.submission.status} />}
      />
      {assignment.description ? <p className="mb-6 max-w-2xl text-ink-2">{assignment.description}</p> : null}

      {submitted ? (
        <div className="mb-6 space-y-4">
          <Card>
            <CardHeader title={t("student.scoreSoFar")} />
            <p className="text-3xl font-semibold text-ink">
              {score(assignment.submission.score, assignment.submission.maxScore)}
            </p>
            {assignment.submission.feedbackStatus === "approved" && assignment.submission.feedback ? (
              <div className="mt-4">
                <p className="text-sm font-medium text-ink-2">{t("feedback.label")}</p>
                <p className="mt-1 text-ink">{assignment.submission.feedback}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-2">{t("student.feedbackPending")}</p>
            )}
            <div className="mt-4">
              <p className="text-sm font-medium text-ink-2">{t("aiUse.statement")}</p>
              <p className="mt-1 text-ink">{assignment.submission.aiUseNote ?? t("aiUse.none")}</p>
            </div>
          </Card>
        </div>
      ) : null}

      {submitted ? (
        <ol className="space-y-4">
          {assignment.questions.map((question, index) => {
            const correct = breakdown.get(question.id);
            const answer = assignment.submission.answers[question.id];
            const answerText =
              question.type === "multiple_choice" && answer !== undefined
                ? question.options?.[Number(answer)] ?? answer
                : answer;
            return (
              <li key={question.id} className="rounded-lg border border-line bg-surface p-4">
                <p className="font-medium text-ink">
                  {index + 1}. {question.prompt}
                </p>
                <p className="mt-2 text-sm text-ink-2">{t("common.answer")}</p>
                <p className="text-ink">{answerText || "–"}</p>
                <p className="mt-3 flex items-center gap-2 text-sm font-medium">
                  {correct === true ? (
                    <>
                      <CircleCheckBig aria-hidden="true" className="h-4 w-4 text-good" />
                      <span className="text-good-ink">{t("common.correct")}</span>
                    </>
                  ) : correct === false ? (
                    <>
                      <OctagonAlert aria-hidden="true" className="h-4 w-4 text-critical" />
                      <span className="text-critical-ink">{t("common.notQuite")}</span>
                    </>
                  ) : (
                    <>
                      <CircleHelp aria-hidden="true" className="h-4 w-4 text-warn" />
                      <span className="text-warn-ink">{t("common.needsReview")}</span>
                    </>
                  )}
                </p>
                {question.explanation ? (
                  <p className="mt-2 text-sm text-ink-2">
                    <span className="font-medium text-ink">{t("common.explanation")}:</span> {question.explanation}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <AssignmentForm
          assignmentId={assignment.id}
          questions={assignment.questions}
          coaching={assignment.starterLevel}
        />
      )}

      {submitted ? (
        <Banner tone="info" className="mt-6">
          {t("student.feedbackPending")}
        </Banner>
      ) : null}
    </>
  );
}
