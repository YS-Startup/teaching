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
import type { AiTalkGuide as Guide } from "@/lib/ai/features/ai-talk-guide";

interface GuideResult {
  data: Guide;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * Conversation starters about AI, built from the school's approved-use
 * statement and the tools it has approved. The family decides what to say.
 */
export function AiTalkGuide() {
  const { t, locale } = useLanguage();
  const { busy, error, run } = useAiCall<GuideResult>();
  const [result, setResult] = useState<GuideResult | null>(null);

  async function suggest() {
    const body = await run("/api/parent/ai-talk-guide");
    if (body) setResult(body);
  }

  return (
    <Card>
      <CardHeader
        title={<span id="ai-talk-guide-heading">{t("ai.ai_talk_guide.title")}</span>}
        description={t("ai.ai_talk_guide.intro")}
      />
      <Button variant="secondary" onClick={() => void suggest()} disabled={busy} aria-busy={busy}>
        {t("ai.ai_talk_guide.button")}
      </Button>
      <AiError message={error} />
      {result ? (
        <div className="mt-3" lang={locale}>
          <DraftPanel title={t("ai.ai_talk_guide.title")} note={t("ai.ai_talk_guide.note")}>
            <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              {result.data.starters.map((starter) => (
                <li key={starter.say}>
                  <p className="text-ink">
                    <span className="font-medium">{t("ai.ai_talk_guide.say")}:</span> {starter.say}
                  </p>
                  <p className="text-ink-2">
                    <span className="font-medium text-ink">{t("ai.ai_talk_guide.why")}:</span> {starter.why}
                  </p>
                </li>
              ))}
            </ol>
            <SummaryList title={t("ai.ai_talk_guide.dos")} items={result.data.dos} />
            <SummaryList title={t("ai.ai_talk_guide.donts")} items={result.data.donts} />
            <SummaryList title={t("ai.ai_talk_guide.checkHomework")} items={result.data.checkHomework} />
            <RateDraft feature="ai_talk_guide" />
          </DraftPanel>
        </div>
      ) : null}
    </Card>
  );
}
