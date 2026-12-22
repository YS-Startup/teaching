"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";

/**
 * How far coaching may go on an assignment: off, a guiding question, or a
 * question and the question's own hint. Nothing is saved until the teacher
 * presses save.
 */
export function StarterLevel({ assignmentId, level }: { assignmentId: string; level: number }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [value, setValue] = useState(level);
  const [saved, setSaved] = useState(level);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  // The page refreshes after a save and passes the new level down. Following it here keeps the
  // "Saved." message on screen; remounting this control would take the message away before a
  // person, or a slow reader, had seen it.
  useEffect(() => {
    setValue(level);
    setSaved(level);
  }, [level]);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/teacher/assignments/${encodeURIComponent(assignmentId)}/coaching`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ level: value }),
      });
      const body = (await response.json().catch(() => null)) as { level?: number; error?: { message?: string } } | null;
      if (!response.ok || body?.level === undefined) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
      setSaved(body.level);
      setJustSaved(true);
      router.refresh();
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  const id = `starter-level-${assignmentId}`;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {t("starter.teacher.label")}
      </label>
      <select
        id={id}
        value={value}
        disabled={busy}
        onChange={(event) => {
          setValue(Number(event.target.value));
          setJustSaved(false);
        }}
        className={inputClasses}
      >
        <option value={0}>{t("starter.teacher.off")}</option>
        <option value={1}>{t("starter.teacher.question")}</option>
        <option value={2}>{t("starter.teacher.hintLevel")}</option>
      </select>
      <Button size="sm" variant="secondary" onClick={() => void save()} disabled={busy || value === saved}>
        {t("common.save")}
      </Button>
      {justSaved ? (
        <p role="status" className="text-sm text-good-ink">
          {t("starter.teacher.saved")}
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
