"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ClassAiUseDraft } from "@/lib/ai/features/class-ai-use";
import type { ClassSpaceUsage } from "@/lib/services/ai/teacher-classroom";

interface AiUseResponse {
  data: ClassAiUseDraft;
  /** The counts the description was written from, worked out by the service. */
  usage: ClassSpaceUsage[];
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * How the class uses the study partner, with suggested adjustments to the spaces.
 *
 * The counts are shown beside the description, so the teacher can check what
 * the draft says against the numbers it was written from. The draft is tied
 * to the class it was made for.
 */
export function ClassAiUse({ classId }: { classId: string }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<AiUseResponse>();
  const [shown, setShown] = useState<{ classId: string; response: AiUseResponse } | null>(null);
  const result = shown && shown.classId === classId ? shown.response : null;

  async function describe() {
    const response = await run(`/api/teacher/classes/${encodeURIComponent(classId)}/ai-use`);
    if (response) setShown({ classId, response });
  }

  const columns: Column<ClassSpaceUsage>[] = [
    { key: "title", header: t("ai.class_ai_use.space"), render: (row) => <span className="font-medium text-ink">{row.title}</span> },
    { key: "sessions", header: t("ai.class_ai_use.sessions"), align: "right", render: (row) => <span className="text-ink">{row.sessions}</span> },
    { key: "minutes", header: t("ai.class_ai_use.minutes"), align: "right", render: (row) => <span className="text-ink">{row.minutes}</span> },
    { key: "students", header: t("ai.class_ai_use.students"), align: "right", render: (row) => <span className="text-ink">{row.students}</span> },
    { key: "messages", header: t("ai.class_ai_use.messages"), align: "right", render: (row) => <span className="text-ink">{row.messages}</span> },
    { key: "answerRequests", header: t("ai.class_ai_use.answerRequests"), align: "right", render: (row) => <span className="text-ink">{row.answerRequests}</span> },
    { key: "solutionsShown", header: t("ai.class_ai_use.solutions"), align: "right", render: (row) => <span className="text-ink">{row.solutionsShown}</span> },
    { key: "helpRequests", header: t("ai.class_ai_use.helpRequests"), align: "right", render: (row) => <span className="text-ink">{row.helpRequests}</span> },
    { key: "highestHintStep", header: t("ai.class_ai_use.highestStep"), align: "right", render: (row) => <span className="text-ink">{row.highestHintStep}</span> },
  ];

  const data = result?.data;

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      <Button variant="secondary" onClick={() => void describe()} disabled={busy || !classId} aria-busy={busy}>
        {t("ai.class_ai_use.button")}
      </Button>
      <AiError message={error} />
      {result && data ? (
        <DraftPanel title={t("ai.class_ai_use.title")} note={t("ai.class_ai_use.note")}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          <DataTable
            caption={t("ai.class_ai_use.counts")}
            columns={columns}
            rows={result.usage}
            rowKey={(row) => row.title}
          />
          <SummaryList title={t("ai.class_ai_use.overview")} items={[data.overview]} />
          {data.patterns.length > 0 ? (
            <div>
              <h3 className="text-sm font-medium text-ink">{t("ai.class_ai_use.patterns")}</h3>
              <ul className="mt-1 space-y-2">
                {data.patterns.map((entry) => (
                  <li key={`${entry.pattern}-${entry.detail}`} className="rounded-md border border-line bg-surface p-2 text-sm">
                    <p className="font-medium text-ink">{entry.pattern}</p>
                    <p className="mt-1 text-ink-2">{entry.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <SummaryList title={t("ai.class_ai_use.suggestions")} items={data.suggestions} />
          <SummaryList title={t("ai.classroom.teacherNote")} items={[data.teacherNote]} />
          <RateDraft feature="class_ai_use" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
