import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getEarlyWarning } from "@/lib/services/leader";
import { dateTime, pct } from "@/lib/format";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { InterventionForm } from "./InterventionForm";
import { ReviewForm } from "./ReviewForm";
import { AttendanceOutreach } from "@/components/ai/AttendanceOutreach";
import { InterventionReview } from "@/components/ai/InterventionReview";

export default async function LeaderEarlyWarningPage() {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const students = getEarlyWarning(user.schoolId);

  return (
    <>
      <PageHeader title={t("nav.earlyWarning")} description={t("leader.earlyWarningNote")} />

      {students.length === 0 ? (
        <EmptyState title={t("common.noItems")} />
      ) : (
        <ul className="space-y-4">
          {students.map((student) => (
            <li key={student.studentId}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-ink">
                      {student.name}{" "}
                      <span className="text-sm font-normal text-ink-2">
                        · {t("common.grade")} {student.gradeLevel}
                      </span>
                    </h2>
                    <p className="mt-1 text-sm text-ink-2">
                      {t("leader.attendance")} {pct(student.attendanceRate)} · {t("leader.completion")} {pct(student.completionRate)} ·{" "}
                      {t("teacher.average")} {student.averagePct === null ? "–" : pct(student.averagePct)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={student.level} />
                    <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs text-ink-2">
                      {t("leader.tier")} {student.suggestedTier}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 text-sm font-medium text-ink">{t("leader.factors")}</h3>
                <ul className="mt-1 space-y-1">
                  {student.factors.map((factor) => (
                    <li key={factor.id} className="text-sm text-ink-2">
                      <span className="font-medium text-ink">{factor.label}:</span> {factor.detail}
                    </li>
                  ))}
                </ul>

                <AttendanceOutreach studentId={student.studentId} />

                <details className="mt-3 rounded-md border border-line p-3">
                  <summary className="cursor-pointer text-sm font-medium text-brand">
                    {student.intervention ? `${t("parent.supportPlan")} · ${t("leader.tier")} ${student.intervention.tier}` : t("leader.noPlan")}
                  </summary>
                  {student.intervention ? (
                    <p className="mt-2 text-sm text-ink-2">
                      {student.intervention.goal} — {student.intervention.strategy}
                    </p>
                  ) : null}
                  <InterventionForm
                    studentId={student.studentId}
                    suggestedTier={student.suggestedTier}
                    initial={student.intervention}
                  />
                  {student.intervention ? <InterventionReview studentId={student.studentId} /> : null}
                </details>

                <div className="mt-3 border-t border-line pt-3">
                  <h3 className="text-sm font-medium text-ink">{t("review.latest")}</h3>
                  {student.latestReview ? (
                    <div className="mt-1 space-y-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
                        <StatusBadge status={student.latestReview.decision} />
                        <span>{t("review.levelAtReview")}</span>
                        <StatusBadge status={student.latestReview.levelAtReview} />
                      </p>
                      <p className="text-sm text-ink">{student.latestReview.reason}</p>
                      <p className="text-sm text-ink-2">
                        {t("review.by", {
                          name: student.latestReview.reviewerName,
                          date: dateTime(student.latestReview.createdAt),
                        })}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-ink-2">{t("review.none")}</p>
                  )}
                  <details className="mt-3 rounded-md border border-line p-3">
                    <summary className="cursor-pointer text-sm font-medium text-brand">{t("review.record")}</summary>
                    <ReviewForm studentId={student.studentId} />
                  </details>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
