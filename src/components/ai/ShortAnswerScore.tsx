"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { SummaryList } from "@/components/ai/SummaryList";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ShortAnswerScoreDraft } from "@/lib/ai/features/short-answer-score";

interface ScoreResponse {
  data: ShortAnswerScoreDraft;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * A suggested score for one short answer the teacher judges, with the reason
 * and what the answer does not show. The suggestion is never saved: the
 * score is the teacher's to decide.
 */
export function ShortAnswerScore({ submissionId, questionId }: { submissionId: string; questionId: string }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<ScoreResponse>();
  // The result carries the question it was made for, so a late reply is not
  // shown under another answer.
  const [shown, setShown] = useState<{ questionId: string; response: ScoreResponse } | null>(null);
  const result = shown && shown.questionId === questionId ? shown.response : null;

  async function suggest() {
    const response = await run(`/api/teacher/submissions/${encodeURIComponent(submissionId)}/score-suggestion`, { questionId });
    if (response) setShown({ questionId, response });
  }

  return (
    <div className="mt-2 space-y-2">
      <Button variant="secondary" size="sm" onClick={() => void suggest()} disabled={busy} aria-busy={busy}>
        {t("ai.short_answer_score.button")}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
      {result ? (
        <DraftPanel title={t("ai.short_answer_score.title")} note={t("ai.short_answer_score.note")}>
          {result.provider === "none" ? (
            <p className="text-sm text-ink-2">{t("ai.short_answer_score.rule")}</p>
          ) : (
            <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          )}
          <p className="font-medium text-ink">
            {t("ai.short_answer_score.suggested", { points: result.data.suggestedPoints, max: result.data.maxPoints })}
          </p>
          <SummaryList title={t("ai.short_answer_score.reason")} items={[result.data.reason]} />
          {result.data.missing ? <SummaryList title={t("ai.short_answer_score.missing")} items={[result.data.missing]} /> : null}
          <p className="text-sm text-ink-2">
            {t("ai.short_answer_score.confidence")}:{" "}
            <span className="font-medium text-ink">{t(`ai.short_answer_score.confidence.${result.data.confidence}`)}</span>
          </p>
          <RateDraft feature="short_answer_score" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
