"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { AiDraftHeading, AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ChildSummary as Summary } from "@/lib/ai/feature-tools";
import type { Locale } from "@/lib/types";

/**
 * A plain-language summary of the child's week, in the family's language.
 * Built from what the family can already see on this page; it is not a
 * teacher's report and it decides nothing.
 */
export function ChildSummary({ studentId, lang }: { studentId: string; lang: Locale }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<{ data: Summary }>();
  const [summary, setSummary] = useState<Summary | null>(null);

  async function summarise() {
    const body = await run(`/api/parent/children/${encodeURIComponent(studentId)}/summary`);
    if (body) setSummary(body.data);
  }

  return (
    <section aria-labelledby="child-summary-heading" className="mt-6">
      <Card>
        <CardHeader
          title={<span id="child-summary-heading">{t("ai.childSummaryTitle")}</span>}
          description={t("ai.childSummaryNote")}
        />
        <Button variant="secondary" onClick={() => void summarise()} disabled={busy} aria-busy={busy}>
          {t("ai.childSummary")}
        </Button>
        <AiError message={error} />
        {summary ? (
          <div role="status" lang={lang} className="mt-3 space-y-3 rounded-md border border-line bg-surface-2 p-3">
            <AiDraftHeading title={t("ai.childSummaryTitle")} note={t("ai.childSummaryNote")} />
            <p className="text-base font-medium text-ink">{summary.headline}</p>
            <SummaryList title={t("ai.goingWell")} items={summary.goingWell} empty={t("ai.noneFound")} />
            <SummaryList title={t("ai.needsAttention")} items={summary.needsAttention} empty={t("ai.noneFound")} />
            <SummaryList title={t("ai.atHome")} items={summary.atHome} />
            <SummaryList title={t("ai.questionsToAsk")} items={summary.questionsToAsk} />
          </div>
        ) : null}
      </Card>
    </section>
  );
}
