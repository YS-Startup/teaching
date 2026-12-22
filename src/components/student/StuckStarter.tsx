"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

/**
 * "Help me start" on one question of an assignment the teacher has opened to
 * coaching. The study partner asks a guiding question and never gives the
 * answer. What the student types is not saved.
 */
export function StuckStarter({ assignmentId, questionId }: { assignmentId: string; questionId: string }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<{ questionId: string; reply: string; helpsLeft: number } | null>(null);

  async function ask() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/student/assignments/${encodeURIComponent(assignmentId)}/starter`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ questionId, text: tried }),
      });
      const body = (await response.json().catch(() => null)) as
        | { reply?: string; helpsLeft?: number; error?: { message?: string } }
        | null;
      if (!response.ok || !body?.reply) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
      setShown({ questionId, reply: body.reply, helpsLeft: body.helpsLeft ?? 0 });
      setTried("");
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  // A reply that arrives after the student has moved to another question is not shown there.
  const result = shown && shown.questionId === questionId ? shown : null;

  return (
    <div className="mt-3 border-t border-line pt-3">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        disabled={busy}
      >
        {t("starter.button")}
      </Button>
      {open ? (
        <div className="mt-2 space-y-3 rounded-md border border-line bg-surface-2 p-3">
          <p className="text-sm text-ink-2">{t("starter.note")}</p>
          <Field label={t("starter.label")} htmlFor={`starter-tried-${questionId}`}>
            <textarea
              id={`starter-tried-${questionId}`}
              rows={2}
              maxLength={1000}
              value={tried}
              onChange={(event) => setTried(event.target.value)}
              disabled={busy}
              className={inputClasses}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => void ask()} disabled={busy} aria-busy={busy}>
              {t("starter.ask")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)} disabled={busy}>
              {t("starter.close")}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-[#b42318]">
              {error}
            </p>
          ) : null}
          {result ? (
            <div role="status" className="space-y-2 rounded-md border border-line bg-surface p-3">
              <p className="text-sm font-medium text-ink">{`${t("app.name")} · AI`}</p>
              <p className="text-ink">{result.reply}</p>
              <p className="text-sm text-ink-2">{t("starter.left", { count: result.helpsLeft })}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
