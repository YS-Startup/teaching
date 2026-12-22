"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { FormSummary as Summary, FormSummaryTheme } from "@/lib/ai/features/form-summary";

/** What the route returns: the summary, what it was read from, and which provider wrote it. */
interface FormSummaryResult {
  data: Summary;
  responses: number;
  answers: number;
  provider: string;
  model: string;
  fallback: boolean;
}

/** The summary with the form it was made for, so a late reply is not shown under another. */
interface ShownSummary {
  formId: string;
  result: FormSummaryResult;
}

/**
 * Summarises the free-text answers of a form, with no names. Nothing is
 * saved and no family is contacted from here.
 */
export function FormSummary({ formId }: { formId: string }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<FormSummaryResult>();
  const [shown, setShown] = useState<ShownSummary | null>(null);
  const result = shown && shown.formId === formId ? shown.result : null;

  const columns: Column<FormSummaryTheme>[] = [
    { key: "theme", header: t("ai.form_summary.themes"), render: (theme) => theme.theme },
    { key: "count", header: t("ai.form_summary.answers"), align: "right", render: (theme) => theme.count },
    {
      key: "examples",
      header: t("ai.form_summary.examples"),
      render: (theme) =>
        theme.examples.length === 0 ? (
          <span className="text-ink-2">–</span>
        ) : (
          <ul className="space-y-1">
            {theme.examples.map((example) => (
              <li key={example}>{example}</li>
            ))}
          </ul>
        ),
    },
  ];

  async function summarise() {
    const body = await run(`/api/forms/${encodeURIComponent(formId)}/summary`);
    if (body) setShown({ formId, result: body });
  }

  return (
    <div className="space-y-3 border-t border-line pt-4">
      <div>
        <p className="text-sm font-medium text-ink">{t("ai.form_summary.title")}</p>
        <p className="mt-1 text-sm text-ink-2">{t("ai.form_summary.intro")}</p>
      </div>
      <Button variant="secondary" size="sm" onClick={() => void summarise()} disabled={busy} aria-busy={busy}>
        {t("ai.form_summary.button")}
      </Button>
      <AiError message={error} />

      {result ? (
        <DraftPanel title={t("ai.form_summary.title")} note={t("ai.form_summary.note")}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          <p className="text-sm text-ink-2">
            {t("ai.form_summary.basedOn", { responses: result.responses, answers: result.answers })}
          </p>
          <SummaryList title={t("ai.form_summary.overview")} items={[result.data.overview]} />
          <DataTable
            caption={t("ai.form_summary.themes")}
            columns={columns}
            rows={result.data.themes}
            rowKey={(theme) => theme.theme}
            empty={<p className="text-sm text-ink-2">{t("ai.form_summary.noThemes")}</p>}
          />
          <SummaryList title={t("ai.form_summary.followUp")} items={result.data.followUp} />
          <SummaryList title={t("ai.form_summary.check")} items={[result.data.teacherNote]} />
          <RateDraft feature="form_summary" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
