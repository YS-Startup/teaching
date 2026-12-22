"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SummaryList } from "@/components/ai/SummaryList";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { DictKey } from "@/lib/i18n/translate";
import type { InterventionReviewDraft } from "@/lib/ai/features/intervention-review";

interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
  /** Days since the plan started, worked out by rule on the server. */
  daysSinceStart: number;
}

/**
 * A draft review of whether a support plan is working, from the record before
 * and after it started. It never changes the plan and never records a
 * decision: an educator does that.
 */
export function InterventionReview({ studentId }: { studentId: string }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<AiResponse>();
  // The result carries the student it was made for, so a late reply is never
  // shown under another student.
  const [shown, setShown] = useState<{ studentId: string; response: AiResponse } | null>(null);
  const result = shown && shown.studentId === studentId ? shown.response : null;
  const data = result ? (result.data as InterventionReviewDraft) : null;

  async function draft() {
    const response = await run("/api/leader/ai/intervention-review", { studentId });
    if (response) setShown({ studentId, response });
  }

  return (
    <div className="mt-3 space-y-3">
      <p className="text-sm text-ink-2">{t("ai.intervention_review.intro")}</p>
      <Button variant="secondary" size="sm" onClick={() => void draft()} disabled={busy} aria-busy={busy}>
        {t("ai.intervention_review.button")}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}

      {result && data ? (
        <DraftPanel title={t("ai.intervention_review.title")} note={t("ai.intervention_review.note")}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
            <span className="text-ink-2">{t("ai.intervention_review.status")}</span>
            <StatusBadge
              status={data.status}
              label={t(`ai.intervention_review.status.${data.status}` as DictKey)}
            />
            <span className="text-ink-2">
              {t("ai.intervention_review.days", { days: result.daysSinceStart })}
            </span>
          </p>
          <SummaryList title={t("ai.intervention_review.changed")} items={data.changed} />
          <SummaryList title={t("ai.intervention_review.draftNote")} items={[data.note]} />
          <SummaryList title={t("ai.intervention_review.questions")} items={data.questions} />
          <SummaryList title={t("ai.intervention_review.caution")} items={[data.caution]} />
          <RateDraft feature="intervention_review" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
