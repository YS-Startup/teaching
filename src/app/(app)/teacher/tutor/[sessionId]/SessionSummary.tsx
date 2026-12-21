"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { AiDraftHeading, AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { SessionSummary as Summary } from "@/lib/ai/feature-tools";

/**
 * One click gives the teacher a summary of the session, so they do not have
 * to read the whole transcript. It is a draft for the teacher only: the
 * student and the family never see it.
 */
export function SessionSummary({ sessionId }: { sessionId: string }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<{ data: Summary }>();
  const [summary, setSummary] = useState<Summary | null>(null);

  async function summarise() {
    const body = await run(`/api/tutor/sessions/${sessionId}/summary`);
    if (body) setSummary(body.data);
  }

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      <Button variant="secondary" size="sm" onClick={() => void summarise()} disabled={busy} aria-busy={busy}>
        {t("ai.summary")}
      </Button>
      <AiError message={error} />
      {summary ? (
        <div role="status" className="space-y-3 rounded-md border border-line bg-surface-2 p-3">
          <AiDraftHeading title={t("ai.summaryTitle")} note={t("ai.summaryNote")} />
          <SummaryList title={t("ai.overview")} items={[summary.overview]} />
          <SummaryList title={t("ai.strengths")} items={summary.strengths} empty={t("ai.noneFound")} />
          <SummaryList title={t("ai.struggles")} items={summary.struggles} empty={t("ai.noneFound")} />
          <SummaryList title={t("ai.aiUse")} items={[summary.aiUse]} />
          <SummaryList title={t("ai.nextStep")} items={[summary.nextStep]} />
        </div>
      ) : null}
    </div>
  );
}
