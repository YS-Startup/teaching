import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listAwaitingFeedback, listReviewQueue, type ReviewItem } from "@/lib/services/teacher";
import { relativeTime, score } from "@/lib/format";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { AiLabel } from "@/components/ui/Card";

function Queue({ title, id, items, t }: { title: string; id: string; items: ReviewItem[]; t: (key: never) => string }) {
  return (
    <section aria-labelledby={id}>
      <Card>
        <CardHeader title={<span id={id}>{title}</span>} />
        {items.length === 0 ? (
          <EmptyState title={t("common.noItems" as never)} />
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.submissionId}>
                <Link
                  href={`/teacher/grading/${item.submissionId}`}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-line px-3 py-2 hover:bg-surface-2"
                >
                  <span className="min-w-0">
                    <span className="block font-medium text-ink">
                      {item.studentName} · {item.assignmentTitle}
                    </span>
                    <span className="block text-sm text-ink-2">
                      {item.className}
                      {item.submittedAt ? ` · ${relativeTime(item.submittedAt)}` : ""}
                      {item.score !== null ? ` · ${score(item.score, item.maxScore)}` : ""}
                    </span>
                    {item.aiDraft ? (
                      <span className="mt-1 block truncate text-sm text-ink-2">
                        <AiLabel>{t("common.aiDraft" as never)}</AiLabel> {item.aiDraft}
                      </span>
                    ) : null}
                  </span>
                  <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-2" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}

export default async function TeacherGradingPage() {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const drafts = listReviewQueue(user.id);
  const awaiting = listAwaitingFeedback(user.id, 30);

  return (
    <>
      <PageHeader title={t("nav.grading")} description={t("teacher.draftNotice")} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Queue title={t("teacher.reviewQueue")} id="drafts-heading" items={drafts} t={t} />
        <Queue title={t("teacher.awaiting")} id="awaiting-heading" items={awaiting} t={t} />
      </div>
    </>
  );
}
