"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ThreadSummary as Summary } from "@/lib/ai/features/thread-summary";

interface SummaryResult {
  data: Summary;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * The family's recent messages with the school in four parts: what they were
 * about, what was agreed, what is to do and what is still open. It is written
 * from their own messages, with names removed, and nothing is stored.
 */
export function ThreadSummary() {
  const { t, locale } = useLanguage();
  const { busy, error, run } = useAiCall<SummaryResult>();
  const [result, setResult] = useState<SummaryResult | null>(null);

  async function summarise() {
    const body = await run("/api/messages/summary");
    if (body) setResult(body);
  }

  return (
    <section aria-labelledby="thread-summary-heading" className="mb-4">
      <h3 id="thread-summary-heading" className="text-base font-semibold text-ink">
        {t("ai.thread_summary.title")}
      </h3>
      <div className="mt-2">
        <Button variant="secondary" size="sm" onClick={() => void summarise()} disabled={busy} aria-busy={busy}>
          {t("ai.thread_summary.button")}
        </Button>
      </div>
      <AiError message={error} />
      {result ? (
        <div className="mt-3" lang={locale}>
          <DraftPanel title={t("ai.thread_summary.title")} note={t("ai.thread_summary.note")}>
            <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
            <SummaryList title={t("ai.thread_summary.summary")} items={[result.data.summary]} />
            <SummaryList title={t("ai.thread_summary.agreed")} items={result.data.agreed} empty={t("ai.noneFound")} />
            <SummaryList title={t("ai.thread_summary.toDo")} items={result.data.toDo} empty={t("ai.noneFound")} />
            <SummaryList
              title={t("ai.thread_summary.openQuestions")}
              items={result.data.openQuestions}
              empty={t("ai.noneFound")}
            />
            <RateDraft feature="thread_summary" />
          </DraftPanel>
        </div>
      ) : null}
    </section>
  );
}
