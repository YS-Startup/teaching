"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

/** Tell the school why a child will be absent. */
export function AbsenceForm({ studentId, defaultDate }: { studentId: string; defaultDate: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [date, setDate] = useState(defaultDate);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSent(false);
    try {
      const response = await fetch("/api/parent/absence", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ studentId, date, reason }),
      });
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
      setReason("");
      setSent(true);
      router.refresh();
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label={t("parent.absenceDate")} htmlFor="absence-date" required>
        <input id="absence-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} className={inputClasses} required />
      </Field>
      <Field label={t("parent.absenceReason")} htmlFor="absence-reason" required>
        <textarea id="absence-reason" rows={2} value={reason} onChange={(event) => setReason(event.target.value)} className={inputClasses} required />
      </Field>
      <Button type="submit" disabled={busy || !reason.trim()}>
        {t("parent.reportAbsence")}
      </Button>
      {sent ? (
        <p role="status" className="text-sm text-good-ink">
          {t("parent.absenceSent")}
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
