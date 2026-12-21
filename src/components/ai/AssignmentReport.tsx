"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { AiDraftHeading, AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { AssignmentReport as Report } from "@/lib/ai/feature-tools";
import type { ReportStudent } from "@/lib/services/ai";

interface AssignmentOption {
  id: string;
  title: string;
  submitted: number;
  assigned: number;
}

interface ReportResult {
  data: Report;
  students: ReportStudent[];
}

/** The report, with the assignment it was run for, so a late reply cannot be shown under another. */
interface ShownReport extends ReportResult {
  assignmentId: string;
}

/**
 * What one assignment shows about a class: where the gaps are and what to
 * reteach. The draft names no student; the list of students to check in with
 * is worked out by a fixed rule on the page, not by the AI.
 */
export function AssignmentReport({ assignments }: { assignments: AssignmentOption[] }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(
    assignments.find((assignment) => assignment.submitted > 0)?.id ?? assignments[0]?.id ?? "",
  );
  const { busy, error, run } = useAiCall<ReportResult>();
  const [shown, setShown] = useState<ShownReport | null>(null);
  const result = shown && shown.assignmentId === selected ? shown : null;

  if (assignments.length === 0) return null;

  async function report() {
    const assignmentId = selected;
    const body = await run(`/api/teacher/assignments/${encodeURIComponent(assignmentId)}/report`);
    if (body) setShown({ ...body, assignmentId });
  }

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      <div className="flex flex-wrap items-end gap-2">
        {/* The select shrinks with the screen: its longest option is wider than a small phone. */}
        <div className="min-w-0 flex-1 basis-64">
          <Field label={t("ai.reportFor")} htmlFor="report-assignment">
            <select
              id="report-assignment"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              disabled={busy}
              className={inputClasses}
            >
              {assignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.title} ·{" "}
                  {t("ai.submittedCount", { submitted: assignment.submitted, assigned: assignment.assigned })}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Button variant="secondary" onClick={() => void report()} disabled={busy || !selected} aria-busy={busy}>
          {t("ai.report")}
        </Button>
      </div>
      <AiError message={error} />
      {result ? (
        <div role="status" className="space-y-4 rounded-md border border-line bg-surface-2 p-3">
          <AiDraftHeading title={t("ai.reportTitle")} note={t("ai.reportNote")} />
          <SummaryList title={t("ai.overview")} items={[result.data.overview]} />
          {result.data.gaps.length > 0 ? (
            <div>
              <h3 className="text-sm font-medium text-ink">{t("ai.gaps")}</h3>
              <ul className="mt-1 space-y-2">
                {result.data.gaps.map((gap) => (
                  <li key={gap.question} className="rounded-md border border-line bg-surface p-2 text-sm">
                    <p className="font-medium text-ink">{gap.question}</p>
                    <p className="mt-1 text-ink">
                      <span className="text-ink-2">{t("ai.misconception")}:</span> {gap.misconception}
                    </p>
                    <p className="mt-1 text-ink">
                      <span className="text-ink-2">{t("ai.reteach")}:</span> {gap.reteach}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <SummaryList title={t("ai.review")} items={result.data.review} />
          <SummaryList title={t("ai.smallGroup")} items={[result.data.smallGroup]} />
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.studentsToCheck")}</h3>
            <p className="mt-1 text-sm text-ink-2">{t("ai.studentsToCheckNote")}</p>
            {result.students.length === 0 ? (
              <p className="mt-1 text-sm text-ink-2">{t("ai.noneFound")}</p>
            ) : (
              <ul className="mt-1 list-disc pl-5 text-sm text-ink">
                {result.students.map((student) => (
                  <li key={student.studentId}>
                    {student.name} · {student.correct} / {student.total}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
