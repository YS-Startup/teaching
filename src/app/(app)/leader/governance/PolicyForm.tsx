"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { listSystems } from "@/lib/domain/systems";
import type { SchoolPolicy } from "@/lib/types";
import { PolicyStatement } from "@/components/ai/PolicyStatement";

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** The school's AI policy: the system it runs on, who may use the tutor, for how long, and who is the safeguarding lead. */
export function PolicyForm({ initial }: { initial: SchoolPolicy }) {
  const { t, locale } = useLanguage();
  const router = useRouter();
  const [system, setSystem] = useState(initial.system);
  const [aiEnabled, setAiEnabled] = useState(initial.aiEnabled);
  const [grades, setGrades] = useState<number[]>(initial.tutorEnabledGrades);
  const [limit, setLimit] = useState(initial.defaultSessionLimitMinutes);
  const [retention, setRetention] = useState(initial.retentionDays);
  const [leadName, setLeadName] = useState(initial.safeguardingLeadName);
  const [leadEmail, setLeadEmail] = useState(initial.safeguardingLeadEmail);
  const [statement, setStatement] = useState(initial.approvedStatement);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function toggleGrade(grade: number) {
    setGrades((current) =>
      current.includes(grade) ? current.filter((value) => value !== grade) : [...current, grade].sort((a, b) => a - b),
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/leader/policy", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          system,
          aiEnabled,
          tutorEnabledGrades: grades,
          defaultSessionLimitMinutes: limit,
          retentionDays: retention,
          safeguardingLeadName: leadName,
          safeguardingLeadEmail: leadEmail,
          approvedStatement: statement,
        }),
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
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={aiEnabled} onChange={(event) => setAiEnabled(event.target.checked)} className="h-4 w-4" />
        <span className="text-ink">{t("leader.aiEnabled")}</span>
      </label>

      <Field label={t("leader.schoolSystem")} htmlFor="policy-system" hint={t("leader.schoolSystemHint")}>
        <select id="policy-system" value={system} onChange={(event) => setSystem(event.target.value)} className={inputClasses}>
          {listSystems().map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name[locale]}
            </option>
          ))}
        </select>
      </Field>

      <fieldset>
        <legend className="text-sm font-medium text-ink">{t("leader.tutorGrades")}</legend>
        <div className="mt-1 flex flex-wrap gap-1">
          {GRADES.map((grade) => (
            <label key={grade} className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-md border border-line px-2">
              <input
                type="checkbox"
                checked={grades.includes(grade)}
                onChange={() => toggleGrade(grade)}
                className="h-4 w-4"
              />
              <span className="text-sm text-ink">{grade}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("leader.sessionLimit")} htmlFor="policy-limit">
          <input id="policy-limit" type="number" min={5} max={60} value={limit} onChange={(event) => setLimit(Number(event.target.value))} className={inputClasses} />
        </Field>
        <Field label={t("leader.retention")} htmlFor="policy-retention">
          <input id="policy-retention" type="number" min={30} max={3650} value={retention} onChange={(event) => setRetention(Number(event.target.value))} className={inputClasses} />
        </Field>
        <Field label={t("leader.safeguardingLead")} htmlFor="policy-lead">
          <input id="policy-lead" value={leadName} onChange={(event) => setLeadName(event.target.value)} className={inputClasses} />
        </Field>
        <Field label={t("leader.safeguardingEmail")} htmlFor="policy-email">
          <input id="policy-email" type="email" value={leadEmail} onChange={(event) => setLeadEmail(event.target.value)} className={inputClasses} />
        </Field>
      </div>

      <Field label={t("leader.statement")} htmlFor="policy-statement">
        <textarea id="policy-statement" rows={3} value={statement} onChange={(event) => setStatement(event.target.value)} className={inputClasses} />
      </Field>

      <PolicyStatement statement={statement} onUse={setStatement} />

      <Button type="submit" disabled={busy}>
        {t("common.save")}
      </Button>
      {saved ? (
        <p role="status" className="text-sm text-good-ink">
          {t("leader.policySaved")}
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
