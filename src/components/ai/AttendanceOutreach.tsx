"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Banner";
import { SummaryList } from "@/components/ai/SummaryList";
import { CopyDraftButton, DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { AttendanceOutreachDraft } from "@/lib/ai/features/attendance-outreach";

interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
  /** False when no family contact is on file for the student. */
  familyContact: boolean;
}

/**
 * An outreach plan for a student flagged for attendance, with a first message
 * in the family's language. The plan sends nothing: a person decides who
 * contacts the family and what is sent.
 */
export function AttendanceOutreach({ studentId }: { studentId: string }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<AiResponse>();
  // The result carries the student it was made for, so a late reply is never
  // shown under another student.
  const [shown, setShown] = useState<{ studentId: string; response: AiResponse } | null>(null);
  const result = shown && shown.studentId === studentId ? shown.response : null;
  const data = result ? (result.data as AttendanceOutreachDraft) : null;

  async function draft() {
    const response = await run("/api/leader/ai/attendance-outreach", { studentId });
    if (response) setShown({ studentId, response });
  }

  return (
    <div className="mt-3 space-y-3">
      <p className="text-sm text-ink-2">{t("ai.attendance_outreach.intro")}</p>
      <Button variant="secondary" size="sm" onClick={() => void draft()} disabled={busy} aria-busy={busy}>
        {t("ai.attendance_outreach.button")}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}

      {result && data ? (
        <DraftPanel title={t("ai.attendance_outreach.title")} note={t("ai.attendance_outreach.note")}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          {result.familyContact ? null : (
            <Banner tone="warn">{t("ai.attendance_outreach.noContact")}</Banner>
          )}
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.attendance_outreach.steps")}</h3>
            <ol className="mt-1 space-y-2">
              {data.steps.map((step) => (
                <li key={`${step.when}:${step.who}`} className="rounded-md border border-line bg-surface p-2 text-sm">
                  <p className="font-medium text-ink">
                    {step.when} · <span className="font-normal text-ink-2">{step.who}</span>
                  </p>
                  <p className="mt-1 text-ink">{step.what}</p>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.attendance_outreach.message")}</h3>
            <div className="mt-1 space-y-1 rounded-md border border-line bg-surface p-2 text-sm">
              <p className="font-medium text-ink">
                <span className="text-ink-2">{t("ai.attendance_outreach.subject")}:</span> {data.firstMessage.subject}
              </p>
              <p className="whitespace-pre-line text-ink">{data.firstMessage.body}</p>
            </div>
            <div className="mt-2">
              <CopyDraftButton
                text={`${data.firstMessage.subject}\n\n${data.firstMessage.body}`}
              />
            </div>
          </div>
          <SummaryList title={t("ai.attendance_outreach.caution")} items={[data.caution]} />
          <RateDraft feature="attendance_outreach" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
