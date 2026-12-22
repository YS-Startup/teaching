"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { CopyDraftButton, DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { CoverLessonDraft } from "@/lib/ai/features/cover-lesson";

interface CoverResponse {
  data: CoverLessonDraft;
  provider: string;
  model: string;
  fallback: boolean;
}

type TimelineStep = CoverLessonDraft["timeline"][number];

/**
 * A cover lesson a substitute can run, from the work still due and the spaces of the class.
 *
 * The draft is tied to the class it was made for, so a late reply is never
 * shown under another class.
 */
export function CoverLesson({ classId }: { classId: string }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<CoverResponse>();
  const [shown, setShown] = useState<{ classId: string; response: CoverResponse } | null>(null);
  const result = shown && shown.classId === classId ? shown.response : null;

  async function draft() {
    const response = await run(`/api/teacher/classes/${encodeURIComponent(classId)}/cover-lesson`);
    if (response) setShown({ classId, response });
  }

  const columns: Column<TimelineStep>[] = [
    { key: "minutes", header: t("ai.cover_lesson.minutes"), align: "right", render: (step) => <span className="text-ink">{step.minutes}</span> },
    { key: "title", header: t("ai.cover_lesson.timeline"), render: (step) => <span className="font-medium text-ink">{step.title}</span> },
    { key: "whatToDo", header: t("ai.cover_lesson.whatToDo"), render: (step) => <span className="text-ink-2">{step.whatToDo}</span> },
  ];

  const data = result?.data;
  const plain = data
    ? [
        data.title,
        `${t("ai.cover_lesson.objective")}: ${data.objective}`,
        ...data.timeline.map((step) => `${step.minutes} min. ${step.title}: ${step.whatToDo}`),
        `${t("ai.cover_lesson.collect")}:`,
        ...data.whatToCollect.map((item) => `- ${item}`),
        `${t("ai.cover_lesson.stuck")}: ${data.ifStudentsAreStuck}`,
      ].join("\n")
    : "";

  return (
    <div className="space-y-3">
      <Button variant="secondary" onClick={() => void draft()} disabled={busy || !classId} aria-busy={busy}>
        {t("ai.cover_lesson.button")}
      </Button>
      <AiError message={error} />
      {result && data ? (
        <DraftPanel title={t("ai.cover_lesson.title")} note={t("ai.cover_lesson.note")}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          <p className="font-medium text-ink">{data.title}</p>
          <SummaryList title={t("ai.cover_lesson.objective")} items={[data.objective]} />
          <DataTable
            caption={t("ai.cover_lesson.timeline")}
            columns={columns}
            rows={data.timeline}
            rowKey={(step) => `${step.minutes}-${step.title}`}
          />
          <SummaryList title={t("ai.cover_lesson.collect")} items={data.whatToCollect} />
          <SummaryList title={t("ai.cover_lesson.stuck")} items={[data.ifStudentsAreStuck]} />
          <SummaryList title={t("ai.classroom.teacherNote")} items={[data.teacherNote]} />
          <CopyDraftButton text={plain} />
          <RateDraft feature="cover_lesson" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
