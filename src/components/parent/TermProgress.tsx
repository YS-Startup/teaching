"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { TermProgress as Progress } from "@/lib/ai/features/term-progress";
import type { Locale } from "@/lib/types";

interface ProgressResult {
  data: Progress;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * The term so far in plain language, for the family. It restates what they can
 * already see on this page; it is not a teacher's report and decides nothing.
 */
export function TermProgress({ studentId, lang }: { studentId: string; lang: Locale }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<ProgressResult>();
  // Held with the child it was made for, so a late reply is not shown under another child.
  const [shown, setShown] = useState<{ studentId: string; result: ProgressResult } | null>(null);

  async function explain() {
    const body = await run(`/api/parent/children/${encodeURIComponent(studentId)}/term-progress`);
    if (body) setShown({ studentId, result: body });
  }

  const result = shown && shown.studentId === studentId ? shown.result : null;

  return (
    <section aria-labelledby="term-progress-heading">
      <Card>
        <CardHeader
          title={<span id="term-progress-heading">{t("ai.term_progress.title")}</span>}
          description={t("ai.term_progress.intro")}
        />
        <Button variant="secondary" onClick={() => void explain()} disabled={busy} aria-busy={busy}>
          {t("ai.term_progress.button")}
        </Button>
        <AiError message={error} />
        {result ? (
          <div className="mt-3" lang={lang}>
            <DraftPanel title={t("ai.term_progress.title")} note={t("ai.term_progress.note")}>
              <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
              <p className="text-base font-medium text-ink">{result.data.headline}</p>
              <SummaryList title={t("ai.term_progress.attendance")} items={[result.data.attendance]} />
              <SummaryList title={t("ai.term_progress.work")} items={[result.data.work]} />
              <SummaryList title={t("ai.term_progress.feedback")} items={[result.data.feedback]} />
              <SummaryList title={t("ai.term_progress.tutor")} items={[result.data.tutor]} />
              <SummaryList title={t("ai.term_progress.whatToAsk")} items={result.data.whatToAsk} />
              <p className="text-sm text-ink-2">{result.data.reminder}</p>
              <RateDraft feature="term_progress" />
            </DraftPanel>
          </div>
        ) : null}
      </Card>
    </section>
  );
}
