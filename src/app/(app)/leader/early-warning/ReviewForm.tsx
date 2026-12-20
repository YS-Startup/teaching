"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

/**
 * Record what a person decided about a flag and why. The decision is never
 * made here: the system only keeps the record.
 */
export function ReviewForm({ studentId }: { studentId: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [decision, setDecision] = useState("no_action");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/leader/early-warning/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ studentId, decision, reason }),
      });
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
      setReason("");
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t("review.decision")} htmlFor={`review-decision-${studentId}`}>
          <select
            id={`review-decision-${studentId}`}
            value={decision}
            onChange={(event) => setDecision(event.target.value)}
            className={inputClasses}
          >
            <option value="no_action">{t("status.no_action")}</option>
            <option value="action_taken">{t("status.action_taken")}</option>
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label={t("review.reason")} htmlFor={`review-reason-${studentId}`} required>
            <textarea
              id={`review-reason-${studentId}`}
              rows={2}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={inputClasses}
              required
            />
          </Field>
        </div>
      </div>
      <Button type="submit" size="sm" disabled={busy || !reason.trim()}>
        {t("review.save")}
      </Button>
      {saved ? (
        <p role="status" className="text-sm text-good-ink">
          {t("review.saved")}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
    </form>
  );
}
