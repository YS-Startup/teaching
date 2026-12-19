"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

/**
 * Create or update a student's support plan. The suggested tier is only a
 * starting point: the educator chooses the tier, the goal and the strategy.
 */
export function InterventionForm({
  studentId,
  suggestedTier,
  initial,
}: {
  studentId: string;
  suggestedTier: number;
  initial: { tier: number; goal: string; strategy: string } | null;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [tier, setTier] = useState(initial?.tier ?? suggestedTier);
  const [goal, setGoal] = useState(initial?.goal ?? "");
  const [strategy, setStrategy] = useState(initial?.strategy ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/leader/interventions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ studentId, tier, goal, strategy }),
      });
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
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
        <Field label={t("leader.tier")} htmlFor={`tier-${studentId}`}>
          <select id={`tier-${studentId}`} value={tier} onChange={(event) => setTier(Number(event.target.value))} className={inputClasses}>
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label={t("leader.goal")} htmlFor={`goal-${studentId}`} required>
            <input id={`goal-${studentId}`} value={goal} onChange={(event) => setGoal(event.target.value)} className={inputClasses} required />
          </Field>
        </div>
      </div>
      <Field label={t("leader.strategy")} htmlFor={`strategy-${studentId}`} required>
        <textarea
          id={`strategy-${studentId}`}
          rows={2}
          value={strategy}
          onChange={(event) => setStrategy(event.target.value)}
          className={inputClasses}
          required
        />
      </Field>
      <Button type="submit" size="sm" disabled={busy || !goal.trim() || !strategy.trim()}>
        {t("leader.savePlan")}
      </Button>
      {saved ? (
        <p role="status" className="text-sm text-good-ink">
          {t("leader.planSaved")}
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
