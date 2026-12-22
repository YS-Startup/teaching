import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getClassHandoff } from "@/lib/services/teacher";
import { formatDate, todayISO } from "@/lib/domain/dates";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { PrintButton } from "./PrintButton";
import { CoverLesson } from "@/components/ai/CoverLesson";

/**
 * One printable page with everything a substitute needs to run the class.
 * It carries no risk levels, attendance, behaviour, grades, contact details
 * or answer keys: the service builds the payload, this page only lays it out.
 */
export default async function TeacherClassHandoffPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser(["teacher"]);
  const { locale, t } = await getPageContext(user);
  const { id } = await params;
  const handoff = getClassHandoff(user.id, id);
  if (!handoff) notFound();

  const rosterColumns: Column<{ id: string; name: string }>[] = [
    { key: "name", header: t("teacher.name"), render: (row) => <span className="text-ink">{row.name}</span> },
  ];

  return (
    <>
      <Link
        href={`/teacher/classes/${handoff.class.id}`}
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-brand underline underline-offset-2 print:hidden"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("handoff.back")}
      </Link>

      <PageHeader
        title={handoff.class.name}
        description={`${handoff.class.subject} · ${t("common.grade")} ${handoff.class.gradeLevel}${
          handoff.class.room ? ` · ${handoff.class.room}` : ""
        }${handoff.class.period ? ` · ${t("handoff.period")} ${handoff.class.period}` : ""}`}
        action={<PrintButton />}
      />
      <p className="mb-6 text-sm text-ink-2">{t("handoff.generated", { date: formatDate(todayISO(), locale) })}</p>

      <div className="mb-6 print:hidden">
        <CoverLesson classId={handoff.class.id} />
      </div>

      <section aria-labelledby="handoff-spaces-heading">
        <Card>
          <CardHeader title={<span id="handoff-spaces-heading">{t("handoff.spaces")}</span>} />
          {handoff.spaces.length === 0 ? (
            <EmptyState title={t("common.noItems")} />
          ) : (
            <div className="space-y-4">
              {handoff.spaces.map((space) => (
                <article key={space.id} className="rounded-md border border-line p-3">
                  <h3 className="font-semibold text-ink">{space.title}</h3>
                  <dl className="mt-2 space-y-2 text-sm">
                    <div>
                      <dt className="font-medium text-ink">{t("handoff.spaceTopic")}</dt>
                      <dd className="text-ink-2">{space.topic}</dd>
                    </div>
                    {space.instructions ? (
                      <div>
                        <dt className="font-medium text-ink">{t("handoff.instructions")}</dt>
                        <dd className="text-ink-2">{space.instructions}</dd>
                      </div>
                    ) : null}
                    <div>
                      <dt className="font-medium text-ink">{t("tutor.limit")}</dt>
                      <dd className="text-ink-2">
                        {space.timeLimitMinutes} {t("common.minutes")}
                      </dd>
                    </div>
                  </dl>
                  <h4 className="mt-3 text-sm font-medium text-ink">{t("handoff.guardrails")}</h4>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink-2">
                    {space.guardrails.map((guardrail) => (
                      <li key={guardrail.labelKey}>{t(guardrail.labelKey, guardrail.vars)}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </Card>
      </section>

      <section aria-labelledby="handoff-assignments-heading" className="mt-6">
        <Card>
          <CardHeader title={<span id="handoff-assignments-heading">{t("handoff.assignments")}</span>} />
          {handoff.assignments.length === 0 ? (
            <EmptyState title={t("common.noItems")} />
          ) : (
            <div className="space-y-4">
              {handoff.assignments.map((assignment) => (
                <article key={assignment.id} className="rounded-md border border-line p-3">
                  <h3 className="font-semibold text-ink">{assignment.title}</h3>
                  <p className="mt-1 text-sm text-ink-2">
                    {t("common.due")}: {formatDate(assignment.dueDate, locale)}
                  </p>
                  {assignment.description ? (
                    <p className="mt-2 text-sm text-ink-2">
                      <span className="font-medium text-ink">{t("handoff.description")}:</span>{" "}
                      {assignment.description}
                    </p>
                  ) : null}

                  <h4 className="mt-3 text-sm font-medium text-ink">{t("handoff.questions")}</h4>
                  <ol className="mt-1 space-y-3 text-sm">
                    {assignment.questions.map((question) => (
                      <li key={question.id}>
                        <p className="text-ink">
                          {question.prompt}{" "}
                          <span className="text-ink-2">
                            ({question.points} {t("common.pointsShort")})
                          </span>
                        </p>
                        {question.options.length > 0 ? (
                          <>
                            <p className="mt-1 text-ink-2">{t("handoff.options")}</p>
                            <ul className="list-disc pl-5 text-ink-2">
                              {question.options.map((option, index) => (
                                <li key={`${question.id}-${index}`}>{option}</li>
                              ))}
                            </ul>
                          </>
                        ) : null}
                        {question.hint ? (
                          <p className="mt-1 text-ink-2">
                            <span className="font-medium text-ink">{t("handoff.hint")}:</span> {question.hint}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>

                  {assignment.rubric.length > 0 ? (
                    <>
                      <h4 className="mt-3 text-sm font-medium text-ink">{t("handoff.rubric")}</h4>
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink-2">
                        {assignment.rubric.map((criterion) => (
                          <li key={criterion.id}>
                            <span className="font-medium text-ink">{criterion.criterion}:</span>{" "}
                            {criterion.lookFor}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </Card>
      </section>

      <section aria-labelledby="handoff-roster-heading" className="mt-6">
        <Card>
          <CardHeader
            title={<span id="handoff-roster-heading">{t("handoff.roster")}</span>}
            description={t("handoff.studentCount", { count: handoff.roster.length })}
          />
          <DataTable
            caption={t("handoff.roster")}
            columns={rosterColumns}
            rows={handoff.roster}
            rowKey={(row) => row.id}
            empty={<EmptyState title={t("common.noItems")} />}
          />
        </Card>
      </section>
    </>
  );
}
