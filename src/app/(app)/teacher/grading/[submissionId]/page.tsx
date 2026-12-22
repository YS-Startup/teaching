import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheckBig, CircleHelp, OctagonAlert } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getSubmissionForTeacher } from "@/lib/services/teacher";
import { score, shortDate } from "@/lib/format";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FeedbackEditor } from "./FeedbackEditor";
import { ShortAnswerScore } from "@/components/ai/ShortAnswerScore";

export default async function TeacherGradingDetailPage({ params }: { params: Promise<{ submissionId: string }> }) {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const { submissionId } = await params;
  const submission = getSubmissionForTeacher(user.id, submissionId);
  if (!submission) notFound();

  const breakdown = new Map(submission.breakdown.map((item) => [item.questionId, item.correct]));

  return (
    <>
      <Link href="/teacher/grading" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-brand underline underline-offset-2">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("nav.grading")}
      </Link>
      <PageHeader
        title={`${submission.studentName} · ${submission.assignmentTitle}`}
        description={`${submission.className}${
          submission.submittedAt ? ` · ${shortDate(submission.submittedAt)}` : ""
        }`}
        action={<StatusBadge status={submission.feedbackStatus} />}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="work-heading">
          <Card>
            <CardHeader
              title={<span id="work-heading">{t("parent.work")}</span>}
              description={`${t("common.score")} ${score(submission.score, submission.maxScore)}`}
            />
            <div className="mb-4 border-b border-line pb-3">
              <p className="text-sm font-medium text-ink">{t("aiUse.statement")}</p>
              {submission.aiUseNote ? (
                <p className="mt-1 text-ink">{submission.aiUseNote}</p>
              ) : (
                <p className="mt-1 text-ink-2">{t("aiUse.none")}</p>
              )}
            </div>
            <ol className="space-y-4">
              {submission.questions.map((question, index) => {
                const answer = submission.answers[question.id];
                const answerText =
                  question.type === "multiple_choice" && answer !== undefined
                    ? question.options?.[Number(answer)] ?? answer
                    : answer;
                const correct = breakdown.get(question.id);
                return (
                  <li key={question.id} className="border-b border-line pb-3 last:border-b-0">
                    <p className="font-medium text-ink">
                      {index + 1}. {question.prompt}
                    </p>
                    <p className="mt-1 text-ink">{answerText || "–"}</p>
                    <p className="mt-1 flex items-center gap-2 text-sm">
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
                    {correct === null ? (
                      <ShortAnswerScore submissionId={submission.id} questionId={question.id} />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </Card>
        </section>

        <section aria-labelledby="feedback-heading">
          <Card>
            <CardHeader title={<span id="feedback-heading">{t("feedback.label")}</span>} />
            <FeedbackEditor
              submissionId={submission.id}
              initialText={submission.feedback ?? submission.aiDraft ?? ""}
              status={submission.feedbackStatus}
            />
          </Card>
        </section>
      </div>
    </>
  );
}
