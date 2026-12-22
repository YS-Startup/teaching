"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";

export function LessonCheck({
  lessonId,
  question,
  options,
  completed,
}: {
  lessonId: string;
  question: string;
  options: string[];
  completed: boolean;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<{ correct: boolean; explanation: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (selected === null) return;
    setBusy(true);
    try {
      const response = await fetch("/api/student/literacy", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lessonId, selectedIndex: selected }),
      });
      if (response.ok) {
        const body = (await response.json()) as { correct: boolean; explanation: string };
        setResult(body);
        if (body.correct) router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 rounded-md border border-line bg-surface-2 p-3">
      <fieldset>
        <legend className="font-medium text-ink">
          {t("literacy.check")}: {question}
        </legend>
        <div className="mt-2 space-y-1">
          {options.map((option, index) => (
            <label key={option} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-surface">
              <input
                type="radio"
                name={`check-${lessonId}`}
                value={index}
                checked={selected === index}
                onChange={() => setSelected(index)}
                className="mt-1 h-4 w-4 shrink-0"
              />
              <span className="text-ink">{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" size="sm" disabled={busy || selected === null || completed} className="mt-2">
        {t("literacy.complete")}
      </Button>
      {result ? (
        <p role="status" className={`mt-2 text-sm ${result.correct ? "text-good-ink" : "text-warn-ink"}`}>
          {result.correct ? t("literacy.correct") : t("literacy.tryAgain")} {result.explanation}
        </p>
      ) : null}
    </form>
  );
}
