"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { AiError } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { HomeActivities as Activities } from "@/lib/ai/features/home-activities";
import type { Locale } from "@/lib/types";

interface ActivitiesResult {
  data: Activities;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * Three concrete activities for home, tied to the child's current work and
 * the feedback the teacher has approved. Written by AI from what the family
 * can already see on this page; the family decides what to do.
 */
export function HomeActivities({ studentId, lang }: { studentId: string; lang: Locale }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<ActivitiesResult>();
  // Held with the child it was made for, so a late reply is not shown under another child.
  const [shown, setShown] = useState<{ studentId: string; result: ActivitiesResult } | null>(null);

  async function suggest() {
    const body = await run(`/api/parent/children/${encodeURIComponent(studentId)}/home-activities`);
    if (body) setShown({ studentId, result: body });
  }

  const result = shown && shown.studentId === studentId ? shown.result : null;

  return (
    <section aria-labelledby="home-activities-heading">
      <Card>
        <CardHeader
          title={<span id="home-activities-heading">{t("ai.home_activities.title")}</span>}
          description={t("ai.home_activities.intro")}
        />
        <Button variant="secondary" onClick={() => void suggest()} disabled={busy} aria-busy={busy}>
          {t("ai.home_activities.button")}
        </Button>
        <AiError message={error} />
        {result ? (
          <div className="mt-3" lang={lang}>
            <DraftPanel title={t("ai.home_activities.title")} note={t("ai.home_activities.note")}>
              <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
              <ol className="list-decimal space-y-3 pl-5 text-sm">
                {result.data.activities.map((activity) => (
                  <li key={activity.title}>
                    <p className="font-medium text-ink">
                      {activity.title} · {t("ai.home_activities.minutes", { count: activity.minutes })}
                    </p>
                    <p className="text-ink">
                      <span className="font-medium">{t("ai.home_activities.whatToDo")}:</span> {activity.whatToDo}
                    </p>
                    <p className="text-ink-2">
                      <span className="font-medium text-ink">{t("ai.home_activities.whatToSay")}:</span>{" "}
                      {activity.whatToSay}
                    </p>
                    <p className="text-ink-2">
                      <span className="font-medium text-ink">{t("ai.home_activities.why")}:</span> {activity.why}
                    </p>
                  </li>
                ))}
              </ol>
              <p className="text-sm text-ink-2">{result.data.reminder}</p>
              <RateDraft feature="home_activities" />
            </DraftPanel>
          </div>
        ) : null}
      </Card>
    </section>
  );
}
