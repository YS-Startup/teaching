"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { SummaryList } from "@/components/ai/SummaryList";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { SafetyPatternsDraft } from "@/lib/ai/features/safety-patterns";

interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * Patterns in the safety alerts of the last 30 days, from counts only: no
 * excerpt and no student name is sent, so the draft cannot say what a student
 * wrote. The safeguarding team decides what to check.
 */
export function SafetyPatterns(_props: Record<string, never>) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<AiResponse>();
  const [shown, setShown] = useState<AiResponse | null>(null);

  async function draft() {
    const response = await run("/api/leader/ai/safety-patterns");
    if (response) setShown(response);
  }

  const data = shown ? (shown.data as SafetyPatternsDraft) : null;

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">{t("ai.safety_patterns.intro")}</p>
      <Button variant="secondary" onClick={() => void draft()} disabled={busy} aria-busy={busy}>
        {t("ai.safety_patterns.button")}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}

      {shown && data ? (
        <DraftPanel title={t("ai.safety_patterns.title")} note={t("ai.safety_patterns.note")}>
          <ProviderNote provider={shown.provider} model={shown.model} fallback={shown.fallback} />
          <p className="text-sm text-ink">{data.overview}</p>
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.safety_patterns.patterns")}</h3>
            <ul className="mt-1 space-y-2">
              {data.patterns.map((entry) => (
                <li key={entry.pattern} className="rounded-md border border-line bg-surface p-2 text-sm">
                  <p className="font-medium text-ink">{entry.pattern}</p>
                  <p className="mt-1 text-ink-2">{entry.detail}</p>
                </li>
              ))}
            </ul>
          </div>
          <SummaryList title={t("ai.safety_patterns.questions")} items={data.questions} />
          <SummaryList title={t("ai.safety_patterns.whatToCheck")} items={data.whatToCheck} />
          <SummaryList title={t("ai.safety_patterns.caution")} items={[data.caution]} />
          <RateDraft feature="safety_patterns" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
