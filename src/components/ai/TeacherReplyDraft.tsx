"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { TeacherReplyDraft as Draft } from "@/lib/ai/features/teacher-reply";

interface ReplyResponse {
  data: Draft;
  provider: string;
  model: string;
  fallback: boolean;
  /** True when the service replaced a draft that stated an answer. */
  replaced: boolean;
}

/**
 * Drafts a short teacher message into a live session. onUse fills the message box; the teacher sends it.
 *
 * The draft is tied to the session it was made for, so a reply that arrives
 * after the page has moved on to another session is not shown.
 */
export function TeacherReplyDraft({ sessionId, onUse }: { sessionId: string; onUse: (text: string) => void }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<ReplyResponse>();
  const [shown, setShown] = useState<{ sessionId: string; response: ReplyResponse; used: boolean } | null>(null);
  const result = shown && shown.sessionId === sessionId ? shown : null;

  async function draft() {
    const response = await run(`/api/tutor/sessions/${encodeURIComponent(sessionId)}/teacher-reply`);
    if (response) setShown({ sessionId, response, used: false });
  }

  return (
    <div className="space-y-3">
      <Button variant="secondary" size="sm" onClick={() => void draft()} disabled={busy} aria-busy={busy}>
        {t("ai.teacher_reply.button")}
      </Button>
      <AiError message={error} />
      {result ? (
        <DraftPanel title={t("ai.teacher_reply.title")} note={t("ai.teacher_reply.note")}>
          <ProviderNote provider={result.response.provider} model={result.response.model} fallback={result.response.fallback} />
          <p className="text-sm text-ink">{result.response.data.message}</p>
          <SummaryList title={t("ai.teacher_reply.why")} items={[result.response.data.why]} />
          {result.response.replaced ? (
            <p className="text-sm text-ink-2">{t("ai.teacher_reply.replaced")}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                onUse(result.response.data.message);
                setShown({ ...result, used: true });
              }}
            >
              {t("ai.teacher_reply.use")}
            </Button>
            {result.used ? (
              <p role="status" className="text-sm text-good-ink">
                {t("ai.teacher_reply.used")}
              </p>
            ) : null}
          </div>
          <RateDraft feature="teacher_reply" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
