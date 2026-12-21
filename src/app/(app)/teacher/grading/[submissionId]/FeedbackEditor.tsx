"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Banner";
import { Field } from "@/components/ui/Field";
import { AiLabel } from "@/components/ui/Card";
import { AiDraftHeading, SummaryList } from "@/components/ai/SummaryList";
import type { FeedbackCheck } from "@/lib/ai/feature-tools";
import type { DictKey } from "@/lib/i18n/translate";
import type { FeedbackStatus } from "@/lib/types";

/**
 * Draft, edit, approve. The AI can draft; only the teacher's own text is
 * released, and only when the teacher presses approve.
 */
export function FeedbackEditor({
  submissionId,
  initialText,
  status,
}: {
  submissionId: string;
  initialText: string;
  status: FeedbackStatus;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [check, setCheck] = useState<FeedbackCheck | null>(null);

  async function call(url: string, init: RequestInit): Promise<Record<string, unknown> | null> {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(url, init);
      const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
      if (!response.ok) {
        setError((body?.error as { message?: string } | undefined)?.message ?? t("error.generic"));
        return null;
      }
      return body;
    } catch {
      setError(t("error.generic"));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    const body = await call(`/api/teacher/submissions/${submissionId}/feedback`, { method: "POST" });
    if (!body) return;
    setText(String(body.draft ?? ""));
    setAiNote(`${body.provider} · ${body.model}`);
    // The check on screen was about the old wording.
    setCheck(null);
  }

  /**
   * Check the wording before it is released. The check is advisory: it never
   * changes the text on its own, and the teacher can approve either version.
   */
  async function runCheck() {
    const body = await call(`/api/teacher/submissions/${submissionId}/feedback/check`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ feedback: text }),
    });
    if (body) setCheck((body as { data: FeedbackCheck }).data);
  }

  async function act(action: "save_draft" | "approve" | "return") {
    setCheck(null);
    const body = await call(`/api/teacher/submissions/${submissionId}/feedback`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, feedback: text }),
    });
    if (!body) return;
    setMessage(
      action === "approve"
        ? t("feedback.approved")
        : action === "save_draft"
          ? t("feedback.saved")
          : t("feedback.returned"),
    );
    if (action === "return") {
      setText("");
      setAiNote(null);
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Banner tone="info">{t("teacher.draftNotice")}</Banner>
      <Field label={t("feedback.label")} htmlFor="feedback">
        <textarea
          id="feedback"
          rows={6}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            // The check was about the old wording.
            setCheck(null);
          }}
          className={inputClasses}
          disabled={busy}
        />
      </Field>
      {aiNote ? (
        <p className="text-sm text-ink-2">
          <AiLabel>{t("common.aiDraft")}</AiLabel> {aiNote}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={generate} disabled={busy} aria-busy={busy}>
          {t("teacher.generate")}
        </Button>
        <Button variant="secondary" onClick={() => act("save_draft")} disabled={busy}>
          {t("teacher.saveDraft")}
        </Button>
        <Button variant="secondary" onClick={runCheck} disabled={busy || text.trim().length < 5} aria-busy={busy}>
          {t("ai.check")}
        </Button>
        <Button onClick={() => act("approve")} disabled={busy || !text.trim()}>
          {t("teacher.approve")}
        </Button>
        {status !== "none" ? (
          <Button variant="ghost" onClick={() => act("return")} disabled={busy}>
            {t("teacher.return")}
          </Button>
        ) : null}
      </div>
      {check ? (
        <div role="status" className="space-y-3 rounded-md border border-line bg-surface-2 p-3">
          <AiDraftHeading title={t("ai.checkTitle")} />
          {check.flags.length === 0 ? (
            <p className="text-sm text-good-ink">{t("ai.checkClean")}</p>
          ) : (
            <>
              <div>
                <h3 className="text-sm font-medium text-ink">{t("ai.flags")}</h3>
                <ul className="mt-1 space-y-2 text-sm">
                  {check.flags.map((flag) => (
                    <li key={`${flag.kind}:${flag.phrase}`} className="rounded-md border border-line bg-surface p-2">
                      <p className="font-medium text-ink">
                        {t(`ai.flag.${flag.kind}` as DictKey)}: “{flag.phrase}”
                      </p>
                      <p className="mt-1 text-ink">{flag.why}</p>
                      <p className="mt-1 text-ink-2">{flag.suggestion}</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-medium text-ink">{t("ai.revised")}</h3>
                <p className="mt-1 text-sm text-ink">{check.revised}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-2"
                  onClick={() => {
                    setText(check.revised);
                    setCheck(null);
                  }}
                >
                  {t("ai.useRevision")}
                </Button>
              </div>
            </>
          )}
          <SummaryList title={t("ai.alignment")} items={[check.alignment]} />
        </div>
      ) : null}
      {message ? (
        <p role="status" className="text-sm text-good-ink">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
