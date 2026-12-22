"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { AiLabel } from "@/components/ui/Card";
import { AiError } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { Locale } from "@/lib/types";

/** What the `translate` tool returns: the text, the language, and whether the provider had one. */
interface Translation {
  text: string;
  targetLocale: Locale;
  machine: true;
  available: boolean;
}

interface TranslationResult {
  data: Translation;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * Translates the approved teacher feedback on one piece of work into the
 * family's language. The original stays above it on the page and nothing is
 * stored. When the provider holds no translation, this says so and shows
 * nothing else.
 */
export function FeedbackTranslation({ assignmentId, studentId }: { assignmentId: string; studentId?: string }) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<TranslationResult>();
  // The result carries the work it was made for, so a reply that arrives after
  // the family has moved on is not shown under another piece of work.
  const [shown, setShown] = useState<{ assignmentId: string; result: TranslationResult } | null>(null);

  /** The child whose page this is: the prop when given, otherwise the page's own segment. */
  function childId(): string {
    if (studentId) return studentId;
    if (typeof window === "undefined") return "";
    const match = /\/parent\/children\/([^/?#]+)/.exec(window.location.pathname);
    return match ? decodeURIComponent(match[1]) : "";
  }

  async function translate() {
    const id = childId();
    if (!id) return;
    const body = await run(`/api/parent/children/${encodeURIComponent(id)}/feedback-translation`, { assignmentId });
    if (body) setShown({ assignmentId, result: body });
  }

  const result = shown && shown.assignmentId === assignmentId ? shown.result : null;

  return (
    <div className="mt-2">
      <Button variant="ghost" size="sm" onClick={() => void translate()} disabled={busy} aria-busy={busy}>
        {t("ai.feedback_translation.button")}
      </Button>
      <AiError message={error} />
      {result && !result.data.available ? (
        <p role="status" className="mt-2 text-sm text-ink-2">
          {t("ai.feedback_translation.unavailable")}
        </p>
      ) : null}
      {result && result.data.available ? (
        <div role="status" className="mt-2 rounded-md border border-line bg-surface-2 p-3 text-sm">
          <p className="font-medium text-ink">
            <AiLabel>{t("common.machineTranslation")}</AiLabel>
          </p>
          <p className="mt-1 text-ink" lang={result.data.targetLocale}>
            {result.data.text}
          </p>
          <p className="mt-2 text-ink-2">{t("ai.feedback_translation.note")}</p>
        </div>
      ) : null}
    </div>
  );
}
